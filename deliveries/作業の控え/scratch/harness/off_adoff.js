// AI DIRECT COMMAND 区切り2：オフシーズンの操作の試験。本物のコマンドライン（ai-manager.mjs）を別のプロセスとして呼ぶ。
// node off_adoff.js <headlessDir> <workDir> <out.json>
// 1シーズン（1995年阪神・ラッキーゾーンあり・130試合）を進めて、シーズン中のドラフトのボードから、次の年の開幕の前まで。
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const [hdir, wdir, outF] = process.argv.slice(2), HD = path.resolve(hdir), CLI = path.join(HD, 'ai-manager.mjs');
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = {}; const rec = (id, ok, ev) => { R[id] = { status: ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${ok ? 'PASS' : 'FAIL'} ${JSON.stringify(ev).slice(0, 1500)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const info = (id, ev) => { R[id] = { status: 'INFO', evidence: ev }; fs.writeSync(1, `${id} INFO ${JSON.stringify(ev).slice(0, 1200)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const sha = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 16);
const hrms = () => Number(process.hrtime.bigint() / 1000000n);
const run = (args, opt = {}) => { const t0 = hrms(); const r = cp.spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', maxBuffer: 1 << 28, timeout: opt.timeout || 3600000 }); let j = null; try { j = JSON.parse(r.stdout); } catch (e) { j = { ok: false, parseError: String(e), stdout: String(r.stdout).slice(0, 300), stderr: String(r.stderr).slice(-600) }; } j._ms = hrms() - t0; return j; };
const stateOf = f => { const raw = JSON.parse(fs.readFileSync(f, 'utf8')); return { h: sha(JSON.stringify(raw.state)), rng: sha(JSON.stringify(raw.meta.rng)), day: raw.state.day, rev: raw.meta.revision }; };
const cpSave = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); for (const s of ['', '.manifest.json']) if (fs.existsSync(from + s)) fs.copyFileSync(from + s, to + s); else fs.rmSync(to + s, { force: true }); };
const fileSha = f => sha(fs.readFileSync(f));
const keysOf = r => (r && r.offseason && r.offseason.pending || []).map(x => x.key);
(async () => {
  const A = path.join(wdir, 'a', 'cur.json'); fs.mkdirSync(path.dirname(A), { recursive: true });
  const i1 = run(['init', '--save', A, '--team', 'T', '--year', '1995', '--lucky-zone', 'on', '--games', '130', '--seed', '7']);
  // ---- 1. シーズン中に、ドラフトの指名ボードの判断待ちで止まる（--stop-on decision）→ 候補の一覧・調査・ボード ----
  const s1 = run(['advance', '--save', A, '--until', 'season-end', '--stop-on', 'decision', '--mode', 'continuous', '--report', 'summary']);
  const nd = (s1.report && s1.report.nextDecisions || []).filter(d => d.kind === 'offseason');
  const DB0 = path.join(wdir, 'db0', 'cur.json'); cpSave(A, DB0);
  const L1 = run(['draft', '--save', A, '--limit', '10']);
  const top = (L1.candidates || []).slice(0, 6), c0 = top[0] || {};
  const iv1 = run(['draft', '--save', A, '--investigate', c0.id]), iv2 = run(['draft', '--save', A, '--investigate', c0.name || c0.id]);
  const L2 = run(['draft', '--save', A, '--limit', '200']); const c0b = (L2.candidates || []).find(c => c.id === c0.id) || {};
  const board = top.map(c => c.id).slice(0, 5); const bd = run(['draft', '--save', A, '--board', board.join(','), '--picks', '5']);
  rec('OFF-DRAFT-BOARD', i1.ok && s1.ok && /^decision/.test(s1.stopReason || '') && /draft:board/.test(s1.stopReason) && nd.some(d => /draft:board/.test(d.key)) && L1.ok && L1.stage === '調査' && top.length >= 5 && iv1.ok && iv2.ok && L2.investigationsLeft === L1.investigationsLeft - 2 && (c0b.range[1] - c0b.range[0]) < (c0.range[1] - c0.range[0]) && bd.ok && bd.result && bd.result.board.length === 5,
    { note: 'シーズン中（8月下旬）に指名ボードの判断待ちが出たところで止まる。候補の一覧（スカウトの推定）・調査（調べるほど推定の幅がせまくなる。名前でも指定できる）・ボードと指名人数を決める', stop: s1.stopReason, date: s1.range, nextDecision: nd[0] && nd[0].text, candidates: L1.totalCandidates, invLeft: [L1.investigationsLeft, L2.investigationsLeft], range: [c0.range, c0b.range], board: bd.result && bd.result.board });
  // ---- 2. シーズンの終わりまで → ポストシーズン → ドラフト会議（ボードの順に指名・抽選に外れたら次の候補） ----
  const s2 = run(['advance', '--save', A, '--until', 'season-end', '--mode', 'continuous', '--report', 'none']);
  const SE = path.join(wdir, 'seasonEnd', 'cur.json'); cpSave(A, SE);
  const o1 = run(['offseason', 'advance', '--save', A]);
  const L3 = run(['draft', '--save', A, '--limit', '5']);
  const picks = (L3.myPicks || []).map(x => x.candidate), lots = L3.lots || [];
  /* 1位：ボードの最初の候補。重なったら抽選。外れたら、残っているボードの次の候補 */
  const lost = lots.filter(l => l.teams.includes('T') && l.win !== 'T').map(l => l.c);
  const taken = new Set(L3.takenByOthers || []);
  /* ボードの規則：自分の指名がボードの候補なら、それより上のボードの候補は、自分が先に指名したか、他球団に取られている。ボードの5人は、自分か他球団のどちらかに指名されている（指名人数5） */
  const skipOk = picks.filter(id => board.includes(id)).every(id => board.slice(0, board.indexOf(id)).every(b => picks.includes(b) || taken.has(b)));
  const firstOk = picks.length > 0 && board.includes(picks[0]) && board.slice(0, board.indexOf(picks[0])).every(b => taken.has(b));
  rec('OFF-DRAFT-MEETING', s2.ok && s2.stopReason === 'season-end' && o1.ok && L3.ok && L3.stage === '会議済み' && picks.length >= 1 && firstOk && skipOk && board.every(b => picks.includes(b) || taken.has(b)),
    { note: 'ボードの順に指名する（ゲームの会議の処理：自分の球団はボードの上から、まだ残っている候補を入札。重なれば抽選、外れれば次の入札でボードの次の候補）。ボードが尽きたらスカウトの推定で選ぶ', board, myPicks: L3.myPicks, lotsWithT: lots.filter(l => l.teams.includes('T')), stop: o1.stopReason, passed: o1.passedEvents });
  // ---- 3. 入団交渉（契約金を上げて提示）・期限切れは標準の条件 ----
  const negs = (L3.negotiations || []).filter(n => n.status === '交渉中');
  const ng = negs[0] ? run(['draft', '--save', A, '--negotiate', negs[0].candidate, '--bonus', String(Math.min(150000000, Math.round(negs[0].bonus * 1.2)))]) : null;
  const L4 = run(['draft', '--save', A]);
  const after = (L4.negotiations || []).find(n => negs[0] && n.candidate === negs[0].candidate);
  rec('OFF-DRAFT-NEG', !!ng && ng.ok && after && after.status !== '交渉中' && ['合意', '入団拒否'].includes(after.status), { note: '指名した選手との入団交渉（契約金の上限は1.5億円）。結果は合意か入団拒否（拒否なら交渉権が消える）', neg: negs[0], result: ng && (ng.result || ng.error), after });
  // ---- 4. FA：残留条件（自分の球団の資格者）→ 宣言 → 他球団の宣言選手への提示・取り下げ ----
  let o2 = o1, guard = 0; const faTrace = [];
  const faL0 = run(['fa', '--save', A]); faTrace.push(faL0.stage);
  /* 資格確定の前なら、資格確定まで1日ずつ */
  let faL = faL0; while (faL.ok && faL.stage === '前' && guard++ < 30) { run(['offseason', 'advance', '--save', A, '--days', '1']); faL = run(['fa', '--save', A]); faTrace.push(faL.stage); }
  const mine = faL.myEligible || []; const stays = [];
  /* A・Bランクの資格者には低い残留条件（宣言して出ていくかもしれない＝人的補償の選択を試す）、ほかは査定案の5%増し */
  for (const e of mine.slice(0, 4)) { const low = ['A', 'B'].includes(e.rank); stays.push(run(['fa', '--save', A, '--stay', e.player.id, '--salary', String(Math.round((e.assessed || 50000000) * (low ? 0.5 : 1.05) / 1e4) * 1e4), '--years', low ? '1' : '2'])); }
  guard = 0; while (faL.ok && faL.stage === '資格確定' && guard++ < 10) { run(['offseason', 'advance', '--save', A, '--days', '1']); faL = run(['fa', '--save', A]); faTrace.push(faL.stage); }
  const decl = (faL.declared || []).filter(d => d.from !== 'T' && !d.result && d.kind !== '海外FA');
  /* 予算の範囲で：A・Bランク（補償がある）を優先し、希望額の安い順に、推定の希望額の1.2倍・3年で提示。予算をこえるとゲームが断る（REJECTED）ので、次の選手へ */
  const order = decl.slice().sort((a, b) => (['A', 'B'].includes(b.rank) - ['A', 'B'].includes(a.rank)) || ((a.estimatedAsk || 0) - (b.estimatedAsk || 0)));
  let tgt = null, of1 = null; const tried = [];
  for (const d of order) { const r = run(['fa', '--save', A, '--offer', d.player.id, '--salary', String(Math.round((d.estimatedAsk || 1e8) * 1.2 / 1e4) * 1e4), '--years', '3']); tried.push([d.player.name, d.rank, r.ok ? 'ok' : r.error && r.error.message.slice(0, 40)]); if (r.ok) { tgt = d; of1 = r; break; } if (tried.length >= 8) break; }
  const tgt2 = order.find(d => d !== tgt && (!tgt || d.player.id !== tgt.player.id));
  const of2 = tgt2 ? run(['fa', '--save', A, '--offer', tgt2.player.id, '--salary', String(Math.round((tgt2.estimatedAsk || 1e8) * 0.9 / 1e4) * 1e4), '--years', '2']) : null;
  const wd = tgt2 ? run(['fa', '--save', A, '--withdraw', tgt2.player.id]) : null;
  const faL2 = run(['fa', '--save', A]); const myOffers = (faL2.declared || []).filter(d => d.myOffer).map(d => d.player.id);
  rec('OFF-FA', mine.length > 0 && stays.every(s => s.ok) && (faL.stage === '交渉') && !!tgt && of1 && of1.ok && (!tgt2 || (of2.ok && wd.ok)) && myOffers.includes(tgt.player.id) && (!tgt2 || !myOffers.includes(tgt2.player.id)),
    { note: '自分の球団のFA資格者に残留条件を示す（宣言の前だけ）。宣言のあとは、他球団から宣言した選手に提示し、取り下げもできる（補償金の予約が解放される）', stages: faTrace, myEligible: mine.map(e => [e.player.name, e.rank]), stays: stays.map(s => s.ok), declaredOthers: decl.length, offer: tgt && [tgt.player.name, tgt.rank, of1 && (of1.ok || of1.error)], tried, withdraw: tgt2 && [tgt2.player.name, wd && wd.ok], myOffers });
  // ---- 5. FAの決着 → 補償（プロテクト・人的補償）。判断待ちが出たところで止まる ----
  o2 = run(['offseason', 'advance', '--save', A]);
  const faL3 = run(['fa', '--save', A]); const res = tgt ? ((faL3.declared || []).find(d => d.player.id === tgt.player.id) || {}).result : null;
  const comp = run(['compensation', '--save', A]); const cases = comp.cases || [];
  const pc = cases.find(c => c.to === 'T' && c.status === 'プロテクト待ち'), sc = cases.find(c => c.from === 'T' && c.status === '選択待ち');
  let pr = null, sl = null; if (pc) { const ids = (pc.pool || []).slice(0, pc.protect).map(x => x.id); pr = run(['compensation', '--save', A, '--protect', pc.case, '--ids', ids.join(',')]); }
  if (sc) { const cand = (sc.candidates || [])[0]; sl = run(['compensation', '--save', A, '--select', sc.case, '--choice', cand ? 'player' : 'money', ...(cand ? ['--player', cand.id] : [])]); }
  const comp2 = run(['compensation', '--save', A]);
  rec('OFF-COMP', o2.ok && (pc ? pr && pr.ok : true) && (sc ? sl && sl.ok : true), { note: '自分の球団がFAで選手を獲得したらプロテクト名簿の提出、選手を失ったら補償を選ぶ（金銭・指名権・プロテクト外の選手）。この試合の流れで起きたものだけを確かめる（起きなかったものは INFO に書く）', stop: o2.stopReason, newDecisions: (o2.newDecisions || []).map(x => x.key).slice(0, 10), signedTarget: res, protectCase: pc ? { case: pc.case, protect: pc.protect, result: pr && (pr.ok ? pr.result : pr.error) } : null, selectCase: sc ? { case: sc.case, result: sl && (sl.ok ? sl.result : sl.error) } : null, after: (comp2.cases || []).map(c => [c.case, c.status]) });
  if (!pc || !sc) info('OFF-COMP-COVER', { protectOccurred: !!pc, selectOccurred: !!sc, note: '起きなかった補償の操作は、この流れでは試せなかった（FAの結果しだい）。プロテクト・選択の関数は、ゲームの編成センターと同じ（offCompProtect・offCompSelect）' });
  // ---- 6. 契約更改：1人に複数年・出来高つき、GMに任せる、全員に査定案、予算をこえたら承認、合意できなければ調停 ----
  guard = 0; let cl = run(['contract', '--save', A, '--limit', '200']); while (cl.ok && !cl.total && guard++ < 10) { run(['offseason', 'advance', '--save', A]); cl = run(['contract', '--save', A, '--limit', '200']); }
  const cs = cl.cases || [], cA = cs[0], cB = cs[1], cC = cs[2], cD = cs[3];
  const rA = cA ? run(['contract', '--save', A, '--offer', cA.player.name, '--salary', String(cA.basis), '--years', '3', '--incentive']) : null;
  const rB = cB ? run(['contract', '--save', A, '--auto', cB.case]) : null;
  /* 承認：予算を大きくこえる額で提示 → 合意すると「承認待ち」→ 承認（球団の承認の範囲なら署名） */
  const rC = cC ? run(['contract', '--save', A, '--offer', cC.case, '--salary', String(Math.round(cC.basis * 30 / 1e4) * 1e4), '--years', '1']) : null;
  const clC = run(['contract', '--save', A, '--limit', '200']); const stC = cC ? ((clC.cases || []).find(x => x.case === cC.case) || { status: '署名' }).status : null;
  const apC = stC === '承認待ち' ? run(['contract', '--save', A, '--approve', cC.case]) : null;
  /* 調停：下限で何度も提示して面談の上限で保留 → 調停の申請 */
  let stD = cD ? cD.status : null, tries = 0; while (cD && !['保留', '署名'].includes(stD) && tries++ < 8) { run(['contract', '--save', A, '--offer', cD.case, '--salary', String(cD.floor), '--years', '1']); const x = run(['contract', '--save', A, '--limit', '200']); stD = ((x.cases || []).find(y => y.case === cD.case) || { status: '署名' }).status; }
  const arD = stD === '保留' ? run(['contract', '--save', A, '--arbitration', cD.case]) : null;
  const all = run(['contract', '--save', A, '--offer-all']);
  const cl2 = run(['contract', '--save', A, '--limit', '200', '--all']); const cnt = {}; for (const x of cl2.cases || []) cnt[x.status] = (cnt[x.status] || 0) + 1;
  rec('OFF-RENEW', cs.length > 0 && rA && rA.ok && rB && rB.ok && rC && rC.ok && all.ok && (stC !== '承認待ち' || (apC && apC.ok)) && (stD !== '保留' || (arD && arD.ok)),
    { note: '契約更改：3年契約・出来高つきの提示、GMに任せる、予算をこえる提示（承認待ちなら承認）、下限での提示をくりかえす（保留なら調停の申請）、全員に査定案。結果（署名・反対提案など）はゲームの交渉の処理', total: cl.total, A: cA && [cA.player.name, rA && (rA.result && rA.result.res || rA.error)], B: cB && [cB.player.name, rB && (rB.result && rB.result.res || rB.error)], C: cC && [cC.player.name, stC, apC && (apC.ok ? 'approved' : apC.error)], D: cD && [cD.player.name, stD, tries, arD && (arD.ok ? 'filed' : arD.error)], offerAll: all.result, statuses: cnt });
  // ---- 7. 現役ドラフト：候補の提出（自分で選ぶ）・2巡目・指名の希望 → 会議の結果 ----
  let ad = run(['active-draft', '--save', A, '--limit', '100']); const adTrace = [ad.stage]; let sub = null, r2 = null, pf = null;
  if (ad.ok && ad.active && ad.stage === '提出受付') { const el = (ad.eligible || []).slice().sort((a, b) => a.ovr - b.ovr).slice(0, Math.max(ad.rules.min || 2, 2)).map(x => x.id); sub = run(['active-draft', '--save', A, '--submit', el.join(',')]); r2 = run(['active-draft', '--save', A, '--round2', 'on']); }
  guard = 0; while (ad.ok && ad.active && ['前', '提出受付'].includes(ad.stage) && guard++ < 12) { run(['offseason', 'advance', '--save', A, '--days', '1']); ad = run(['active-draft', '--save', A, '--limit', '100']); adTrace.push(ad.stage); }
  if (ad.ok && ad.stage === '候補閲覧') { const pref = (ad.candidates || []).slice(0, 3).map(x => x.id); pf = run(['active-draft', '--save', A, '--pref', pref.join(',')]); }
  guard = 0; while (ad.ok && ad.active && ['候補閲覧'].includes(ad.stage) && guard++ < 12) { run(['offseason', 'advance', '--save', A, '--days', '1']); ad = run(['active-draft', '--save', A, '--limit', '100']); adTrace.push(ad.stage); }
  rec('OFF-ADRAFT', ad.ok && (!ad.active || (sub && sub.ok && r2 && r2.ok && pf && pf.ok && /^結果|移籍済/.test(ad.stage))), { note: '現役ドラフト：自分で選んだ候補を提出（条件に合わなければゲームの理由で拒否）・2巡目に参加・指名の希望の順 → 会議の結果', stages: adTrace, submit: sub && (sub.ok || sub.error), round2: r2 && (r2.ok || r2.error), pref: pf && (pf.ok ? pf.result : pf.error), picks: (ad.picks || []).filter(x => JSON.stringify(x).includes('"T"')).slice(0, 4) });
  // ---- 8. 誤った操作は理由つきで拒否、セーブは変わらない。request-id の再送は二重に実行しない ----
  const shaE0 = fileSha(A);
  const e1 = run(['draft', '--save', A, '--board', board.join(',')]);
  const e2 = run(['fa', '--save', A, '--offer', 'p1', '--salary', '100000000', '--years', '2']);
  const e3 = run(['compensation', '--save', A, '--select', 'nocase', '--choice', 'money']);
  const shaE1 = fileSha(A);
  const rid1 = run(['contract', '--save', A, '--offer-all', '--request-id', 'rq-off-1']), rid2 = run(['contract', '--save', A, '--offer-all', '--request-id', 'rq-off-1']);
  rec('OFF-ERR', !e1.ok && e1.error.code === 'REJECTED' && !e2.ok && !e3.ok && shaE0 === shaE1 && rid1.ok && rid2.ok && rid2.replayed === true && rid2.revision === rid1.revision, { note: '時期が違う操作・ない案件は、ゲームの理由で拒否して何も変えない。同じ request-id の再送は確定済みの結果を返す', board: e1.error, fa: e2.error, comp: e3.error, saveUnchanged: shaE0 === shaE1, resend: { first: rid1.revision, again: rid2.revision, replayed: rid2.replayed } });
  // ---- 9. 次のシーズンの開幕の前まで進めて、試合の advance につながる ----
  const op = run(['offseason', 'advance', '--save', A, '--until', 'opening']);
  const st9 = run(['status', '--save', A]); const g1 = run(['advance', '--save', A, '--days', '1', '--report', 'summary']);
  rec('OFF-OPENING', op.ok && op.stopReason === 'opening' && st9.ok && st9.status.year === 2005 && g1.ok && g1.gamesPlayed > 0, { note: '年度の切り替え・キャンプ・オープン戦を進めて、次の年の最初の公式戦の日の前で止まる。そのあと advance で1日進めると、公式戦が行われる', stop: op.stopReason, range: op.range, passed: (op.passedEvents || []).map(e => e.event), myMoves: (op.myMoves || []).length, unresolved: (op.resolvedWithoutAction || []).length, status: st9.status && { date: st9.status.date, year: st9.status.year, phase: st9.status.phase }, firstGames: g1.gamesPlayed, ms: op._ms, timing: op.timingMs });
  // ---- 10. 一括と分割：シーズンの終わりから開幕の前まで、1回で進めても、7日ずつ（間に読取をはさんで）進めても同じ ----
  const X1 = path.join(wdir, 'x1', 'cur.json'), X2 = path.join(wdir, 'x2', 'cur.json'); cpSave(SE, X1); cpSave(SE, X2);
  const xa = run(['offseason', 'advance', '--save', X1, '--until', 'opening']);
  let xb = null, n = 0; do { xb = run(['offseason', 'advance', '--save', X2, '--days', '7']); run(['offseason', 'status', '--save', X2]); run(['contract', '--save', X2]); run(['draft', '--save', X2]); run(['fa', '--save', X2]); run(['active-draft', '--save', X2]); run(['compensation', '--save', X2]); run(['posting', '--save', X2]); n++; } while (xb.ok && !['opening', 'regular-season'].includes(xb.stopReason) && xb.range && xb.range.days > 0 && n < 40);
  const sA = stateOf(X1), sB = stateOf(X2);
  rec('OFF-SPLIT', xa.ok && xb.ok && sA.h === sB.h && sA.rng === sB.rng && sA.day === sB.day, { note: 'シーズンの終わり（表彰の前）から次の年の開幕の前まで（ポストシーズン・ドラフト会議・表彰・FA・契約更改・現役ドラフト・年度の切り替え・キャンプ）。1回で進めても、7日ずつに分けて間に一覧（読取）をはさんでも、確定状態と乱数が同じ', batch: sA, split: sB, commands: n, days: xa.range && xa.range.days });
  // ---- 11. 読取は結果を変えない（シーズン中）：判断待ちの確かめ（--stop-on decision）と full レポートをつけても、同じ日数なら同じ ----
  /* ドラフトのボードの判断待ちがある時期（8月下旬）から：判断待ちの確かめ・full レポート・一覧の読取をはさむ／はさまない */
  const Y1 = path.join(wdir, 'y1', 'cur.json'), Y2 = path.join(wdir, 'y2', 'cur.json'), Y3 = path.join(wdir, 'y3', 'cur.json'), Y4 = path.join(wdir, 'y4', 'cur.json'); for (const f of [Y1, Y2, Y3, Y4]) cpSave(DB0, f);
  const ya = run(['advance', '--save', Y1, '--days', '5', '--report', 'none']);
  for (let i = 0; i < 5; i++) { run(['advance', '--save', Y2, '--days', '1', '--stop-on', 'decision', '--report', 'full']); run(['offseason', 'status', '--save', Y2]); run(['draft', '--save', Y2, '--limit', '200']); run(['fa', '--save', Y2]); run(['contract', '--save', Y2]); }
  const yc = run(['advance', '--save', Y3, '--days', '5', '--mode', 'continuous', '--report', 'none']), yd = run(['advance', '--save', Y4, '--days', '5', '--mode', 'continuous', '--stop-on', 'decision', '--report', 'full']);
  const sY1 = stateOf(Y1), sY2 = stateOf(Y2), sY3 = stateOf(Y3), sY4 = stateOf(Y4);
  rec('OFF-RO', ya.ok && sY1.h === sY2.h && sY1.rng === sY2.rng && yc.ok && yd.ok && sY3.h === sY4.h && sY3.rng === sY4.rng, { note: '判断待ちの一覧を作る処理（契約の推定など）は、オフの記録と計算の一時記憶を前の形にもどすので、試合の結果を変えない。canonical（1日ずつ・間に一覧の読取）と continuous（続けて進める間に毎日判断待ちを確かめる）の両方', canonical: { plain: sY1, withReads: sY2 }, continuous: { plain: sY3, withChecks: sY4 } });
  // ---- 12. ポスティング（試験のために、自分の球団の1人に海外挑戦の希望を出させる）：容認・却下 ----
  const { DotHeadless } = require(HD + '/headless-api.js');
  const P0 = path.join(wdir, 'p0', 'cur.json'); fs.mkdirSync(path.dirname(P0), { recursive: true });
  const Hp = new DotHeadless({ seed: 7, quiet: true }); Hp.loadSave(SE); /* シーズンの終わり → ポストシーズンを進めて、希望の時期（md 100）のあとまで */
  let gd = 0; while (gd++ < 40) { Hp._day(); const md = Hp.ev('num')(Hp._N().S.curMd, -1); if (md >= 101) break; }
  const made = Hp.ev(`(()=>{ const N = CUR_N, my = tmMyTeam(N), T = N.L.teams[my], y = num(N.S.y); const ids = [...T.bat, ...T.pit].filter(id => id !== 'ME' && N.L.players[id]).sort((a, b) => ovrOf(N.L.players[b]) - ovrOf(N.L.players[a])).slice(0, 2);
    const w0 = offMlbWish, e0 = offMlbEst; offMlbWish = (N2, id, yy) => ids.includes(id) ? 1 : 0; offMlbEst = (N2, id) => { const r = e0(N2, id) || {}; return Object.assign({}, r, { talent: Math.max(60, num(r.talent, 60)) }); };
    const P = offPostStore(N); const f0 = P.d && P.d.wish; let n = 0; try { n = offPostWishes(N); } finally { offMlbWish = w0; offMlbEst = e0; } return { n, ids, cases: Object.values(P.cases).filter(c => c.team === my && c.st === '承認待ち').map(c => c.id) }; })()`);
  Hp.exportSave(P0);
  const pl = run(['posting', '--save', P0]); const pcs = (pl.cases || []).filter(c => c.status === '承認待ち');
  const ap = pcs[0] ? run(['posting', '--save', P0, '--approve', pcs[0].case]) : null, rj = pcs[1] ? run(['posting', '--save', P0, '--reject', pcs[1].case, '--reason', '戦力の事情']) : null;
  const pl2 = run(['posting', '--save', P0]);
  rec('OFF-POSTING', made.n >= 1 && pcs.length >= 1 && ap && ap.ok && (!pcs[1] || (rj && rj.ok)) && (pl2.cases || []).every(c => c.status !== '承認待ち'), { note: '試験のために、自分の球団の上位2人に海外挑戦の希望を出させた（ゲームの希望の作り方 offPostWishes を、希望の判定だけ置きかえて呼ぶ）。容認すると公示して交渉へ、却下すると翌年に再協議', made, approve: ap && (ap.ok ? ap.result && (ap.result.c ? ap.result.c.st : ap.result.st || true) : ap.error), reject: rj && (rj.ok ? 'ok' : rj.error), after: (pl2.cases || []).map(c => [c.player.name, c.status]) });
  fs.writeFileSync(path.join(wdir, 'done.txt'), 'ok'); process.exit(0);
})().catch(e => { fs.writeSync(2, String(e && e.stack || e) + '\n'); fs.writeFileSync(outF + '.err', String(e && e.stack || e)); process.exit(1); });
