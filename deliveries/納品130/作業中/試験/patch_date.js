// 日程のずれ（雨天中止）への対応を headless-campaign.js に当てる。node patch_date.js <file>
const fs = require('fs'); const f = process.argv[2]; let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) { console.error('NOT ONCE (' + n + '): ' + a.slice(0, 120)); process.exit(1); } s = s.replace(a, () => b); };
// 1) 日付の窓：計画の何試合めが何日か（c.dateAt）を覚える
rep("const k = sched.findIndex(g => g.date === d); if (k < 0) throw bad('BAD_ARGS',", "const k = sched.findIndex(g => g.date === d); if (k >= 0) (c.dateAt || (c.dateAt = {}))[k] = d; if (k < 0) throw bad('BAD_ARGS',");
// 2) 試合の日付：試合の記録の節（e.r）の日付。計画とのずれ・期間の外を見る
rep("    const d = this.G.state.day > base.day ? this._dateOfDay(this.G.state.day - 1) : this._dateOfDay(this.G.state.day);\n",
    "    let d = null; try { const m = this._cmpRdMD(S, num(e.r)); if (m && m.m && num(m.md) === num(e.md)) d = `${num(S.y)}-${String(m.m).padStart(2, '0')}-${String(m.d).padStart(2, '0')}`; } catch (x) { } /* 試合の記録の節の日付（ゲームの日は3日の単位なので、日の数からは出さない） */\n    const dApprox = !d; if (!d) d = this.G.state.day > base.day ? this._dateOfDay(this.G.state.day - 1) : this._dateOfDay(this.G.state.day);\n    const plan = Z.sched && Z.gi != null ? Z.sched[Z.gi] : null, shift = !!(plan && (plan.date !== d || plan.opp !== e.o || plan.home !== home)), oop = !!(Z.until && d && d > Z.until);\n");
rep("const GR = { e, date: d, round: e.r,", "const GR = { e, date: d, dApprox, plan: plan ? plan.date : null, shift, oop, round: e.r,");
// 3) 点数：日付の窓の試合が別の日になった条件は破った扱い・期間の外の試合は HARD を破った扱い
rep("      let p = s === 'violated' ? 0 : s === 'met' ? 1 : MD ? this._cmpPhi(c, MD.M[i], st1, i) : 0.5; if (s === 'violated') { vAny++; if (c.tier === 0) vH++; }",
    "      if (inW && dMiss(c, gi, GR)) s = 'violated';\n      let p = s === 'violated' ? 0 : s === 'met' ? 1 : MD ? this._cmpPhi(c, MD.M[i], st1, i) : 0.5; if (s === 'violated') { vAny++; if (c.tier === 0) vH++; }");
rep("const c = CC[i], inW = c.inW[gi], st1 = inW ? this._cmpStep(c, C.st[i], f[i], GR) : C.st[i], R = c.restAfter[gi], s = this._cmpCheck(c, st1, R);\n      if (inW",
    "const c = CC[i], inW = c.inW[gi], st1 = inW ? this._cmpStep(c, C.st[i], f[i], GR) : C.st[i], R = c.restAfter[gi]; let s = this._cmpCheck(c, st1, R);\n      if (inW");
rep("    return { adm: vH === 0, vH, vAny, sums, loss, ph, stat };", "    const oop = !!(GR && GR.oop); if (oop) { vH++; vAny++; } /* 期間（月・日付まで）の外の試合（雨天中止で日程がずれた）は採らない */\n    return { adm: vH === 0, vH, vAny, sums, loss, ph, stat, oop };");
rep("  const scal = sc =>", "  const dMiss = (c, gi, GR) => !!(GR && c.dateAt && c.dateAt[gi] != null && GR.date !== c.dateAt[gi]); /* 日付の窓：計画のその試合が、雨天中止などで別の日になった */\n  const scal = sc =>");
// 4) ほしい出来事：日付が合わない試合では持たない
rep("const st = C.st[i], st1 = this._cmpStep(c, st, f[i], GR), R1 = c.restFrom[gi]; let ok = true;\n      if (this._cmpCheck(c, st, R1) === 'met' && !(c.kind === 'count' && c.hi !== INF) && !(c.kind === 'streak' && c.avoid)) continue; want++;",
    "const st = C.st[i], st1 = this._cmpStep(c, st, f[i], GR), R1 = c.restFrom[gi]; let ok = true;\n      if (this._cmpCheck(c, st, R1) === 'met' && !(c.kind === 'count' && c.hi !== INF) && !(c.kind === 'streak' && c.avoid)) continue; want++; if (dMiss(c, gi, GR)) continue;");
// 5) 確定：日付が合わなかった条件の状態に印（dmiss）をつける
rep("    for (let i = 0; i < CC.length; i++) if (CC[i].inW[gi]) C.st[i] = this._cmpStep(CC[i], C.st[i], f[i], GR);",
    "    for (let i = 0; i < CC.length; i++) if (CC[i].inW[gi]) { C.st[i] = this._cmpStep(CC[i], C.st[i], f[i], GR); if (dMiss(CC[i], gi, GR)) C.st[i] = Object.assign({}, C.st[i], { dmiss: (C.st[i].dmiss || []).concat([gi + 1]) }); }");
rep("C.ledger.push({ g: gi + 1, date: GR.date, round: GR.round,", "C.ledger.push({ g: gi + 1, date: GR.date, ...(GR.dApprox ? { dateApprox: true } : {}), ...(GR.shift ? { shifted: true, plannedDate: GR.plan } : {}), round: GR.round,");
// 6) 状態の印を引きつぐ・印があれば破った扱い
rep("  P._cmpStep = function (c, st, f, GR) {", "  P._cmpStep = function (c, st, f, GR) { const r = this._cmpStep0(c, st, f, GR); if (st && st.dmiss && r && r !== st) r.dmiss = st.dmiss; return r; };\n  P._cmpStep0 = function (c, st, f, GR) {");
rep("  P._cmpCheck = function (c, st, R) {", "  P._cmpCheck = function (c, st, R) { if (st && st.dmiss) return 'violated'; return this._cmpCheck0(c, st, R); };\n  P._cmpCheck0 = function (c, st, R) {");
// 7) 条件の見え方：理由
rep("    if (extra && extra.phi != null) o.estimate = r4(extra.phi);\n    return o;",
    "    if (st && st.dmiss) o.reason = { code: 'DATE_MOVED', games: st.dmiss, msg: '指定した日の試合が、雨天中止などで別の日になった（その日の試合として数えない）' };\n    if (extra && extra.phi != null) o.estimate = r4(extra.phi);\n    return o;");
// 8) 期間の終わり：月・日付までの期間で、まだ期間内に自分の試合が残っているなら、増えるとくずれうる条件は「未確定」
rep("  P._cmpFinal = function (C) {\n    const CC = this._cmpCC, conds = CC.map((c, i) => this._cmpCondView(C, i)), met = conds.map(x => x.status === 'met');",
    "  P._cmpFinal = function (C) {\n    const CC = this._cmpCC, conds = CC.map((c, i) => this._cmpCondView(C, i)); let left = null;\n    if (C.until && C.gi >= C.G) { try { const sch = this._cmpSchedule(this._N(), C.my); left = sch.games.filter(g => g.date <= C.until).length; if (left > 0) conds.forEach((o, i) => { const c = CC[i]; if (o.status === 'met' && !((c.kind === 'count' && c.hi === INF) || (c.kind === 'streak' && !c.avoid))) { o.status = 'unverified'; o.reason = { code: 'PERIOD_NOT_OVER', msg: `期間（〜${C.until}）の自分の試合がまだ ${left} 試合ある（雨天中止の振替など）。この先の試合で変わりうるので、満たしたとは言わない` }; } }); } catch (e) { } }\n    const met = conds.map(x => x.status === 'met');");
rep("    return { result: all ? 'achieved' : hardOk && hiOk ? 'achievedHardHigh' : hardOk ? 'achievedHard' : 'unmet', byTier, conditions: conds };",
    "    const out = { result: all ? 'achieved' : hardOk && hiOk ? 'achievedHardHigh' : hardOk ? 'achievedHard' : 'unmet', byTier, conditions: conds };\n    if (left) out.periodGamesLeft = left; const sh = (C.ledger || []).filter(g => g.shifted).map(g => g.g); if (sh.length) out.scheduleShifted = sh; return out;");
// 9) 期間の終わりの日付を覚える（区切りから続けるときも使う）
rep("G: Z.G, sched: Z.sched, gi: 0, st:", "G: Z.G, sched: Z.sched, until: Z.until || null, gi: 0, st:");
// 10) 探索しない残り（playOut）：期間の外の試合は確定しない（ほかの種を 20 回まで試し、だめなら止める）
rep("const GR = this._cmpGR(C, this._cmpBase0); if (!GR) break; const f = this._cmpFeats(GR);",
    "const GR = this._cmpGR(C, this._cmpBase0); if (!GR) break; if (GR.oop) { this._cmpBuf = null; C.oopSkips = (C.oopSkips || 0) + 1; if (cur.t >= 20) { C.periodEnded = { game: C.gi + 1, date: GR.date }; break; } if (this._trial) { try { this.trialEnd(); } catch (e) { } } this.trialBegin({}); continue; } const f = this._cmpFeats(GR);");
// 11) rdMD をキャッシュ
rep("  P._cmpBufNew = function (my) {", "  P._cmpRdMD = function (S, r) { const f = this._cmpRd || (this._cmpRd = this.ev('rdMD')); return f(S, r); };\n  P._cmpBufNew = function (my) {");
fs.writeFileSync(f, s); console.log('patched', f); process.exit(0);
