// AI DIRECT COMMAND 区切り3：選手の移動の試験。本物のコマンドライン（ai-manager.mjs）を別のプロセスとして呼ぶ。
// node off_adros.js <headlessDir> <workDir> <out.json>
// 1995年阪神・ラッキーゾーンあり・130試合：4月末からシーズン中の操作 → 7月の育成ドラフトの人数 → 8月のトレードの締切 → オフ（戦力外・任意引退・自由契約）→ 翌年（育成・復帰）
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const [hdir, wdir, outF] = process.argv.slice(2), HD = path.resolve(hdir), CLI = path.join(HD, 'ai-manager.mjs');
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = {}; const rec = (id, ok, ev) => { R[id] = { status: ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${ok ? 'PASS' : 'FAIL'} ${JSON.stringify(ev).slice(0, 1500)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const info = (id, ev) => { R[id] = { status: 'INFO', evidence: ev }; fs.writeSync(1, `${id} INFO ${JSON.stringify(ev).slice(0, 1200)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const sha = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 16);
const run = args => { const r = cp.spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', maxBuffer: 1 << 28 }); try { return JSON.parse(r.stdout); } catch (e) { return { ok: false, parseError: String(e), stderr: String(r.stderr).slice(-600) }; } };
const stateOf = f => { const raw = JSON.parse(fs.readFileSync(f, 'utf8')); return { h: sha(JSON.stringify(raw.state)), rng: sha(JSON.stringify(raw.meta.rng)), day: raw.state.day }; };
const cpSave = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); for (const s of ['', '.manifest.json']) if (fs.existsSync(from + s)) fs.copyFileSync(from + s, to + s); else fs.rmSync(to + s, { force: true }); };
const fileSha = f => sha(fs.readFileSync(f));
const num0 = v => Number.isFinite(Number(v)) ? Number(v) : 0;
const teamOf = (A, id) => { const raw = JSON.parse(fs.readFileSync(A, 'utf8')); const p = raw.state.npb.L.players[id]; return p ? p.team || null : 'gone'; };
const grp = (r, id) => { for (const [g, L] of [['一軍', [...r.first.batters, ...r.first.pitchers]], ['二軍', [...r.farm.batters, ...r.farm.pitchers]], ['育成', r.ikusei]]) if (L.some(p => p.id === id)) return g; return null; };
(async () => {
  const A = path.join(wdir, 'a', 'cur.json'); fs.mkdirSync(path.dirname(A), { recursive: true });
  run(['init', '--save', A, '--team', 'T', '--year', '1995', '--lucky-zone', 'on', '--games', '130', '--seed', '7']); run(['advance-month', '--save', A, '--report', 'none']);
  const APR = path.join(wdir, 'apr', 'cur.json'); cpSave(A, APR);
  // ---- 1. 一軍と二軍の入れかえ（同じ投手どうし・野手どうし）。投手と野手は入れかえられない ----
  const r0 = run(['roster', '--save', A]); const fb = r0.farm.batters.find(p => !p.foreign && !p.injuredDays), ab = r0.first.batters.filter(p => p.pos !== 'C').slice(-1)[0], fpch = r0.farm.pitchers[0];
  const sw = run(['roster', '--save', A, '--up', fb.name, '--down', ab.id]); const r1 = run(['roster', '--save', A]);
  const bad = run(['roster', '--save', A, '--up', fpch.id, '--down', fb.id]);
  rec('ROS-SWAP', r0.ok && r0.counts.firstBatters === 13 && sw.ok && grp(r1, fb.id) === '一軍' && grp(r1, ab.id) === '二軍' && r1.counts.firstBatters === 13 && !bad.ok && bad.error.code === 'REJECTED', { note: '二軍の野手を一軍に上げ、一軍の野手を二軍に下げる（ゲームの kmSwap。固定・外国人の枠の判定もゲームのまま）。投手と野手の入れかえは理由つきで拒否', up: [fb.name, grp(r1, fb.id)], down: [ab.name, grp(r1, ab.id)], counts: r1.counts, rejected: bad.error });
  // ---- 2. トレード：編成部のおすすめ（乱数を使うので更新）・相手の判断の見こみ・申し込み・成立 ----
  const rv0 = run(['status', '--save', A]).revision; const rc = run(['trade', '--save', A, '--recs', '--limit', '5']); const rv1 = run(['status', '--save', A]).revision;
  const pick = (rc.result && rc.result.recs || []).find(x => x.eval && x.eval.ok) || null;
  const ev = pick ? run(['trade', '--save', A, '--evaluate', '--team', pick.team, '--give', pick.give.map(p => p.id).join(','), '--take', pick.take.map(p => p.id).join(',')]) : null;
  const sh0 = fileSha(A); const ev2 = pick ? run(['trade', '--save', A, '--evaluate', '--team', pick.team, '--give', pick.give.map(p => p.id).join(','), '--take', pick.take.map(p => p.id).join(',')]) : null; const sh1 = fileSha(A);
  const pr = pick ? run(['trade', '--save', A, '--propose', '--team', pick.team, '--give', pick.give.map(p => p.id).join(','), '--take', pick.take.map(p => p.id).join(',')]) : null;
  const moved = pick ? [...pick.give.map(p => [p.name, teamOf(A, p.id)]), ...pick.take.map(p => [p.name, teamOf(A, p.id)])] : [];
  /* 釣り合わない申し込み（二軍の下位1人で相手の一番の選手）→ 断られる */
  const G = run(['roster', '--save', A, '--team', 'G']); const star = [...G.first.batters, ...G.first.pitchers].sort((a, b) => b.ovr - a.ovr)[0]; const weak = run(['roster', '--save', A]).farm.batters.slice().sort((a, b) => a.ovr - b.ovr)[0];
  const no = run(['trade', '--save', A, '--propose', '--team', 'G', '--give', weak.id, '--take', star.id]);
  rec('ROS-TRADE', rc.ok && rv1 === rv0 + 1 && !!pick && ev.ok && ev.accept === true && sh0 === sh1 && pr && pr.ok && pick.give.every(p => teamOf(A, p.id) === pick.team) && pick.take.every(p => teamOf(A, p.id) === 'T') && !no.ok && no.error.code === 'REJECTED',
    { note: '編成部のおすすめ（ゲームの trRecs。案を作るときに乱数を使うので、画面で開いたときと同じくセーブを更新）→ 相手の判断の見こみ（読むだけ）→ 申し込み → 成立して選手が動く。釣り合わない申し込みは相手の言葉で断られる', recs: (rc.result && rc.result.recs || []).length, chosen: pick && { team: pick.team, give: pick.give.map(p => p.name), take: pick.take.map(p => p.name), eval: pick.eval }, evaluate: ev && { accept: ev.accept, msg: ev.msg, ratio: ev.ratio, need: ev.need }, evaluateReadOnly: sh0 === sh1, result: pr && (pr.ok ? pr.result.txt : pr.error), moved, refused: no.error });
  // ---- 3. 届いたトレードの申し入れ：受ける・断る（来るまで1日ずつ進める） ----
  let offers = [], g = 0; while (g++ < 25) { const L = run(['trade', '--save', A]); offers = L.offers || []; if (offers.length) break; run(['advance', '--save', A, '--days', '1', '--report', 'none']); }
  const o1 = offers[0]; const acc = o1 ? run(['trade', '--save', A, '--accept', o1.offer]) : null; const accMoved = o1 ? [...o1.theyGive.map(p => [p.name, teamOf(A, p.id)]), ...o1.theyWant.map(p => [p.name, teamOf(A, p.id)])] : [];
  let o2 = null; g = 0; while (g++ < 25) { const L = run(['trade', '--save', A]); o2 = (L.offers || [])[0]; if (o2) break; run(['advance', '--save', A, '--days', '1', '--report', 'none']); }
  const dec = o2 ? run(['trade', '--save', A, '--decline', o2.offer]) : null; const after2 = o2 ? (run(['trade', '--save', A]).offers || []).some(x => x.offer === o2.offer) : null;
  rec('ROS-OFFER', !!o1 && acc.ok && o1.theyGive.every(p => teamOf(A, p.id) === 'T') && o1.theyWant.every(p => teamOf(A, p.id) === o1.from) && (!o2 || (dec.ok && after2 === false)), { note: '他球団からの申し入れ（ゲームの trOfferGen）を受けると成立し、断ると消える。判断待ち（trade:offer:…）にも出る', accepted: o1 && { from: o1.from, say: o1.say, moved: accMoved }, declined: o2 && { from: o2.from, result: dec && (dec.ok || dec.error), stillListed: after2 } });
  if (!o2) info('ROS-OFFER-DECLINE', { note: '2件目の申し入れが25日のあいだに来なかったので、断る操作は試せなかった' });
  // ---- 4. 外国人の補強：候補・調査・年俸の問い合わせ・契約 ----
  let fl = run(['foreign', '--save', A]); let op = null; if (fl.ok && !fl.generated) { op = run(['foreign', '--save', A, '--open']); fl = run(['foreign', '--save', A]); }
  const c1 = (fl.candidates || [])[0], m0 = fl.money; const sc = c1 ? run(['foreign', '--save', A, '--scout', c1.id]) : null, ak = c1 && !c1.costAsked ? run(['foreign', '--save', A, '--ask', c1.id]) : null;
  const fl2 = run(['foreign', '--save', A]); const c1b = (fl2.candidates || []).find(c => c.id === c1.id) || {};
  const can = (fl2.candidates || []).filter(c => c.cost != null && c.cost <= fl2.money).sort((a, b) => a.cost - b.cost)[0];
  const sg = can ? run(['foreign', '--save', A, '--sign', can.id]) : null; const fl3 = run(['foreign', '--save', A]); const rr = run(['roster', '--save', A]);
  rec('ROS-FOREIGN', fl.ok && fl.generated && !!c1 && sc && sc.ok && (c1.costAsked || (ak && ak.ok)) && !!can && sg && sg.ok && grp(rr, can.id) === '二軍' && fl3.money === m0 - can.cost - num0(sc.result && sc.result.cost) && !(fl3.candidates || []).some(c => c.id === can.id), { note: '候補（スカウトの推定・信頼度）→ 調査の依頼（費用がかかり、結果は日数のあと）→ 代理人への年俸の問い合わせ → 契約（補強資金から払い、二軍に入る。本当の能力は契約してから分かる）', opened: op ? op.ok : 'already', scout: sc && sc.result, ask: ak && (ak.ok ? ak.result : ak.error), stageAfter: c1b.scoutStage, signed: can && { name: can.name, cost: can.cost, estimate: can.scout, real: sg && sg.result && sg.result.ovr }, money: [m0, fl3.money] });
  // ---- 5. ウエイバー公示：受付の期限のあと、請求した球団へ移るか、自由契約 ----
  const wv = run(['roster', '--save', A]).farm.pitchers.slice().sort((a, b) => a.ovr - b.ovr)[0]; const wp = run(['waiver', '--save', A, '--post', wv.id]); const wl = run(['waiver', '--save', A]);
  run(['advance', '--save', A, '--days', '4', '--report', 'none']); const wt = teamOf(A, wv.id), wl2 = run(['waiver', '--save', A]);
  rec('ROS-WAIVER', wp.ok && (wl.waivers || []).some(w => w.mine && w.name && wv.name.includes(w.name)) && wt !== 'T' && !(wl2.waivers || []).some(w => w.case === wp.result.case.id), { note: 'ウエイバーに公示した選手は、受付の期限のあと請求した球団へ移るか、請求がなければ自由契約（ゲームの offWaiver・offWvDecide）', player: wv.name, case: wp.result && wp.result.case.id, due: wp.result && wp.result.case.due, now: wt === null ? '自由契約（所属なし）' : wt });
  // ---- 6. 誤った操作：時期ちがい（8月はトレードの期間ではない）・ない申し入れ・ない候補。何も変えない ----
  run(['advance', '--save', A, '--until', '2004-07-20', '--report', 'none']); const dc = run(['ikusei', '--save', A, '--draft-count', '2']); const ik = run(['ikusei', '--save', A]);
  run(['advance', '--save', A, '--until', '2004-08-10', '--report', 'none']);
  const shE0 = fileSha(A); const e1 = run(['trade', '--save', A, '--propose', '--team', 'G', '--give', weak.id, '--take', star.id]), e2 = run(['trade', '--save', A, '--accept', 'nooffer']), e3 = run(['foreign', '--save', A, '--sign', 'p999999']), e4 = run(['release', '--save', A, '--notify', fb.id]); const shE1 = fileSha(A);
  rec('ROS-ERR', !e1.ok && /期間ではない/.test(e1.error.message) && !e2.ok && !e3.ok && !e4.ok && shE0 === shE1 && dc.ok && ik.draftCount === 2, { note: '8月はトレードの期間ではない（ゲームの kmTradeOpen）。ない申し入れ・ない候補・シーズン中の戦力外通告は理由つきで拒否し、セーブは変わらない。7月は育成ドラフトの指名人数を決められる', trade: e1.error, offer: e2.error, foreign: e3.error, release: e4.error || e4.result, saveUnchanged: shE0 === shE1, ikuseiDraftCount: ik.draftCount });
  // ---- 7. 来季の戦力構想の材料と、AIのメモ ----
  const pl = run(['plan', '--save', A]); const nt = run(['plan', '--save', A, '--note', '来季は救援と外野を補強。若手の捕手を育てる']); const pl2 = run(['plan', '--save', A]);
  rec('ROS-PLAN', pl.ok && pl.season === 2005 && pl.needs && Array.isArray(pl.needs.weak) && pl.depth && pl.payroll && pl.budget > 0 && Array.isArray(pl.contractsEnding) && nt.ok && pl2.myPlan && /救援/.test(pl2.myPlan.text), { note: '来季の弱い所（ゲームの編成部の判定）・グループごとの層・年俸（推定をふくむ）・来季の予算・契約が終わる選手・ベテラン・若手。AIの構想のメモをセーブに残す（ゲームの計算には使わない）', season: pl.season, weak: pl.needs && pl.needs.weak, budget: pl.budget, committed: pl.committed, ending: (pl.contractsEnding || []).length, veterans: (pl.veterans || []).length, prospects: (pl.prospects || []).length, note2: pl2.myPlan });
  // ---- 8. オフ：戦力外通告 → 保留名簿の公示で自由契約。今季限りで引退する選手の扱い・任意引退 ----
  run(['advance', '--save', A, '--until', 'season-end', '--mode', 'continuous', '--report', 'none']); const SE = path.join(wdir, 'se', 'cur.json'); cpSave(A, SE);
  const rl = run(['release', '--save', A, '--limit', '5']); const rc1 = (rl.candidates || [])[0]; const nf = rc1 ? run(['release', '--save', A, '--notify', rc1.id, '--reason', '若手に出場機会を']) : null; const rl2 = run(['release', '--save', A]);
  const rt = run(['retire', '--save', A]); const ann = (rt.retiringThisYear || [])[0]; const md1 = ann ? run(['retire', '--save', A, '--mode', ann.id, '--as', 'free']) : null; const md2 = ann ? run(['retire', '--save', A, '--mode', ann.id, '--as', 'reserve']) : null; const rt2 = run(['retire', '--save', A]);
  const vet = run(['roster', '--save', A]).farm.batters.filter(p => !p.foreign && p.age >= 30).sort((a, b) => a.ovr - b.ovr)[0]; const mk = vet ? run(['retire', '--save', A, '--make', vet.id]) : null;
  const ofs = run(['offseason', 'advance', '--save', A, '--until', 'md:111']); const relTeam = rc1 ? teamOf(A, rc1.id) : null; const fa = run(['freeagent', '--save', A, '--limit', '200']);
  rec('ROS-RELEASE', rl.ok && rl.open && !!rc1 && nf && nf.ok && (rl2.notified || []).some(p => p.id === rc1.id) && (relTeam !== 'T' || /引退/.test(String(nf.result && nf.result.intent))) && rt.ok && (!ann || (md1.ok && md2.ok && ((rt2.retiringThisYear || []).find(p => p.id === ann.id) || {}).mode === '任意引退')) && mk && mk.ok,
    { note: '戦力外の候補（ゲームのAIの案と理由）→ 通告（本人の意向が返る）→ 保留名簿の公示（md 110）で自由契約か引退。今季限りで引退する選手は、任意引退（保有権を残す）か自由契約かを決める。自分の球団の選手を任意引退にする', plan: rl.plan, notified: rc1 && { name: rc1.name, why: rc1.why, intent: nf && nf.result && nf.result.intent, now: relTeam === null ? '所属なし' : relTeam }, retiring: (rt.retiringThisYear || []).map(p => [p.name, p.age, p.mode]), modeToggle: ann && [md1 && md1.result, md2 && md2.result], madeRetired: vet && [vet.name, mk && (mk.ok || mk.error)], stop: ofs.stopReason, freeAgents: (fa.players || []).length });
  // ---- 9. 自由契約の選手（トライアウトの結果つき）に提示 → 本人が選ぶ ----
  const fp = (fa.players || []).filter(p => p.status === '自由契約' && p.from !== 'T').sort((a, b) => b.ovr - a.ovr)[0]; const fo = fp ? run(['freeagent', '--save', A, '--offer', fp.id, '--salary', '30000000']) : null; const fa2 = run(['freeagent', '--save', A, '--limit', '200']); const mine = (fa2.players || []).find(p => fp && p.id === fp.id);
  run(['offseason', 'advance', '--save', A, '--until', 'opening']); const fpTeam = fp ? teamOf(A, fp.id) : null;
  rec('ROS-FREEAGENT', !!fp && fo.ok && mine && mine.myOffer && mine.myOffer.sal === 30000000, { note: '自由契約の選手に年俸を提示（ゲームの offFmOffer）。本人が各球団の提示を比べて1球団と契約する（ゲームの日程で決まる）', player: fp && [fp.name, fp.from, fp.ovr, fp.tryout], offer: mine && mine.myOffer, signedWith: fpTeam });
  // ---- 10. 翌年：任意引退選手の一覧と復帰・育成選手の支配下登録 ----
  const rt3 = run(['retire', '--save', A]); const rv = (rt3.list || []).find(e => vet && e.pid === vet.id) || (rt3.list || []).find(e => e.canReturn); const bk = rv && rv.canReturn ? run(['retire', '--save', A, '--back', rv.pid]) : null; const backTeam = bk && bk.ok ? teamOf(A, (bk.result && (bk.result.id || bk.result.pid)) || rv.pid) : null;
  const ik2 = run(['ikusei', '--save', A]); const ikp = (ik2.players || [])[0]; const pm = ikp ? run(['ikusei', '--save', A, '--promote', ikp.id]) : null; const r9 = run(['roster', '--save', A]);
  rec('ROS-NEXTYEAR', rt3.ok && !!rv && (!rv.canReturn || (bk && bk.ok)) && ik2.ok && (!ikp || (pm && pm.ok && grp(r9, ikp.id) === '二軍')), { note: '年度の切り替えで、任意引退にした選手が任意引退選手の一覧に入る。復帰させると二軍に入る（能力はブランクと年齢で下がる）。7月に決めた人数で育成ドラフトの選手が入り、支配下登録できる', retired: (rt3.list || []).map(e => [e.name, e.status, e.canReturn]), back: bk && (bk.ok ? bk.result : bk.error), backTeam, ikusei: (ik2.players || []).map(p => [p.name, p.score]), promote: pm && (pm.ok ? pm.result : pm.error) });
  if (!ikp) info('ROS-IKUSEI-COVER', { note: '育成選手がいなかったので、支配下登録は試せなかった', draftCount: ik.draftCount, ikusei: ik2 });
  // ---- 11. 読取は結果を変えない：4月末から、一覧（roster・trade の見こみ・plan・foreign・release・waiver・ikusei・retire）をはさむ／はさまない ----
  const Y1 = path.join(wdir, 'y1', 'cur.json'), Y2 = path.join(wdir, 'y2', 'cur.json'); cpSave(APR, Y1); cpSave(APR, Y2);
  run(['advance', '--save', Y1, '--days', '4', '--report', 'none']);
  for (let i = 0; i < 4; i++) { run(['advance', '--save', Y2, '--days', '1', '--report', 'none']); for (const c of [['roster'], ['roster', '--team', 'G'], ['trade'], ['plan'], ['foreign'], ['release'], ['waiver'], ['ikusei'], ['retire'], ['freeagent'], ['offseason', 'status']]) run([...c, '--save', Y2]); }
  const sY1 = stateOf(Y1), sY2 = stateOf(Y2);
  rec('ROS-RO', sY1.h === sY2.h && sY1.rng === sY2.rng, { note: '選手の移動の一覧（読取）をはさんでも、試合の結果と乱数は同じ（編成部のおすすめは乱数を使うので一覧ではなく操作）', plain: sY1, withReads: sY2 });
  fs.writeFileSync(path.join(wdir, 'done.txt'), 'ok'); process.exit(0);
})().catch(e => { fs.writeSync(2, String(e && e.stack || e) + '\n'); fs.writeFileSync(outF + '.err', String(e && e.stack || e)); process.exit(1); });
