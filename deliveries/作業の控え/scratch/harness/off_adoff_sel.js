// 区切り2：人的補償の選択（自分の球団の選手がFAで出ていったとき）の試験。
// この試合の流れ（1995年阪神）では、自分の球団に宣言できる選手（能力58以上）がいないので、試験のために、
// ゲームの宣言の判定（offFaDeclare）のあと、自分の球団のA・Bランクの資格者1人だけ、宣言したのと同じ記録にして、CPU球団の入札（offFaCpuBid）を呼ぶ。
// そのあとは本物のコマンドラインで進めて、補償の選択（compensation --select）を確かめる。
// node off_adoff_sel.js <headlessDir> <seasonEndSave> <workDir> <out.json>
const fs = require('fs'), path = require('path'), cp = require('child_process');
const [hdir, se, wdir, outF] = process.argv.slice(2), HD = path.resolve(hdir), CLI = path.join(HD, 'ai-manager.mjs');
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const run = args => { const r = cp.spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', maxBuffer: 1 << 28 }); try { return JSON.parse(r.stdout); } catch (e) { return { ok: false, parseError: String(e), stderr: String(r.stderr).slice(-400) }; } };
const R = {}; const rec = (id, ok, ev) => { R[id] = { status: ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${ok ? 'PASS' : 'FAIL'} ${JSON.stringify(ev).slice(0, 1500)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const A = path.join(wdir, 'a', 'cur.json'); fs.mkdirSync(path.dirname(A), { recursive: true }); for (const s of ['', '.manifest.json']) if (fs.existsSync(se + s)) fs.copyFileSync(se + s, A + s);
let fa = run(['fa', '--save', A]), g = 0; while (fa.ok && fa.stage === '前' && g++ < 40) { run(['offseason', 'advance', '--save', A, '--days', '1']); fa = run(['fa', '--save', A]); }
const { DotHeadless } = require(HD + '/headless-api.js');
const H = new DotHeadless({ seed: 7, quiet: true }); H.loadSave(A);
const made = H.ev(`(()=>{ const N = CUR_N, y = num(N.S.y), F = offFaY(N, y), my = tmMyTeam(N); if (F.st !== '資格確定') return { st: F.st };
  const id = Object.keys(F.elig).filter(k => F.elig[k].team === my && ['A', 'B'].includes(F.elig[k].rank)).sort((a, b) => ovrOf(N.L.players[b]) - ovrOf(N.L.players[a]))[0]; if (!id) return { st: F.st, none: 1 };
  const K = offFaAsk(N, id); offFaStayOffer(N, id, Math.round(K.A.offer * 0.6 / 1e4) * 1e4, 1);
  /* ゲームの宣言の判定（offFaDeclare）を全員に行ったあと、この1人だけ、宣言した場合と同じ記録にする（offFaDeclare の宣言の分岐と同じ形）。そのあとCPU球団の入札（offFaCpuBid） */
  let n = offFaDeclare(N); const e = F.elig[id], p = N.L.players[id];
  if (!F.decl[id]) { delete F.res[id]; F.decl[id] = { d: tmNowDay(N), kind: '国内FA', team: e.team, mkt: Math.round(K.ask * 1.02), stay: (F.stay[id] || { sal: K.A.offer }).sal, dem: 1 }; p.faY = y; (offFaStore(N).faHist[id] = offFaStore(N).faHist[id] || []).push({ y, k: '宣言', team: e.team }); n++; }
  offFaCpuBid(N);
  return { st: F.st, id, name: N.L.players[id].n, rank: F.elig[id].rank, declared: !!F.decl[id], n, offers: Object.keys(F.offers[id] || {}) }; })()`);
const P1 = path.join(wdir, 'p1', 'cur.json'); fs.mkdirSync(path.dirname(P1), { recursive: true }); H.exportSave(P1);
const adv = run(['offseason', 'advance', '--save', P1]);
const comp = run(['compensation', '--save', P1]); const sc = (comp.cases || []).find(c => c.from === 'T' && c.status === '選択待ち');
const cand = sc && (sc.candidates || [])[0]; const sl = sc ? run(['compensation', '--save', P1, '--select', sc.case, '--choice', cand ? 'player' : 'money', ...(cand ? ['--player', cand.id] : [])]) : null;
const comp2 = run(['compensation', '--save', P1]); const after = sc ? (comp2.cases || []).find(c => c.case === sc.case) : null;
const roster = after && cand ? run(['report', '--save', P1, '--type', 'player', '--player', cand.id]) : null;
rec('OFF-COMP-SELECT', made.declared && !!sc && sl && sl.ok && after && after.status !== '選択待ち' && (!cand || (roster && roster.ok && roster.report && roster.report.team === 'T')),
  { note: '試験のために、ゲームの宣言の判定のあと、自分の球団のA・Bランクの資格者1人だけ宣言したのと同じ記録にした（この球団には宣言できる能力の選手がいない）。CPU球団の入札・移籍先の決定・補償の案件はゲームの処理。他球団へ移籍したら、補償の判断待ちで止まり、プロテクト外の選手を選ぶと自分の球団に来る', made, stop: adv.stopReason, newDecisions: (adv.newDecisions || []).map(x => x.key), case: sc && { case: sc.case, to: sc.to, moneyOnly: sc.moneyOnly, withPlayerMoney: sc.withPlayerMoney, candidates: (sc.candidates || []).length }, select: sl && (sl.ok ? sl.result : sl.error), after: after && [after.status, after.selected], playerNowIn: roster && roster.report && roster.report.team });
process.exit(0);
