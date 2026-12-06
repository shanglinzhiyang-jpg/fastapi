// AI DIRECT COMMAND 区切り5：育成の設定が「表示だけでなく、実際の成長・出場に効く」かの試験。
// node off_addev.js <headlessDir（O49〜）> <headlessDirBefore（O48）> <aprilSave.json> <workDir> <out.json>
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const [hdir, hprev, apr, wdir, outF] = process.argv.slice(2), HD = path.resolve(hdir), CLI = path.join(HD, 'ai-manager.mjs');
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = {}; const rec = (id, ok, ev) => { R[id] = { status: ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${ok ? 'PASS' : 'FAIL'} ${JSON.stringify(ev).slice(0, 1500)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const run = args => { const r = cp.spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', maxBuffer: 1 << 28 }); try { return JSON.parse(r.stdout); } catch (e) { return { ok: false, parseError: String(e), stderr: String(r.stderr).slice(-600) }; } };
const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const load = (hd, file) => { const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); const H = new DotHeadless({ seed: 7, quiet: true }); H.loadSave(file); return H; };
const play = (hd, file, nd, off) => { const H = load(hd, file); if (off) for (const n of off) H.ev(`${n} = undefined`); for (let i = 0; i < nd; i++) H._day(); const S = H._N().S; return { H, N: H._N(), st: sha(JSON.stringify([S.st, S.bs, S.ps, (S.log || []).map(e => [e.r, e.s, e.ls]), S.tm, H._rngState(), Object.values(H._N().L.players).map(p => [p.id, p.con, p.pow, p.eye, p.spd, p.fld, p.arm, p.ctl, p.brk, p.sta, p.vel])])) }; };
const cpf = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); return to; };
const RAT = ['con', 'pow', 'eye', 'spd', 'fld', 'arm', 'ctl', 'brk', 'sta', 'vel'];
(async () => {
  // ---- 1. 設定なしなら O48 と O49 はまったく同じ（能力の変化もふくめて） ----
  const fxOf = H => { try { return typeof H.ev('fxInfo') === 'function'; } catch (e) { return false; } };
  let a = play(hprev, apr, 8), b = play(hdir, apr, 8), mode = 'O48とO49';
  if (!fxOf(a.H) && fxOf(b.H)) { a = play(hdir, apr, 8, ['hlDevFocusK', 'hlFarmBonus']); mode = '同じエンジンで、育成のつなぎ口（二軍の成長・二軍の出場）を外したもの（O51 から演出の乱数を分けたので、O51 より前のエンジンとは試合が同じにならない）'; }
  rec('DEV-NOSET', a.st === b.st, { note: '設定をしていなければ、育成のつなぎ口は何もしないので、8日進めた試合と全選手の能力がまったく同じ', compared: mode, before: a.st, after: b.st });
  // ---- 2. 二軍の若手の重点育成：10日ごとの成長が、すべて重点の能力に入る ----
  const A = cpf(apr, path.join(wdir, 'a', 'cur.json')); const dv = run(['dev', '--save', A]);
  const fb = dv.players.filter(p => p.group === '二軍' && p.pos !== 'P' && p.age <= 26).slice(0, 2), fp = dv.players.filter(p => p.group === '二軍' && p.pos === 'P' && p.age <= 26).slice(0, 1);
  const fc = run(['dev', '--save', A, '--focus', [...fb.map(p => `${p.id}:pow`), ...fp.map(p => `${p.id}:ctl`)].join(',')]);
  const bad = run(['dev', '--save', A, '--focus', `${fb[0].id}:ctl`]);
  const D = 30, X = play(hdir, A, D), Y = play(hdir, apr, D);
  const chk = fb.map(p => { const q = X.N.L.players[p.id], r = Y.N.L.players[p.id]; const others = ['con', 'eye', 'spd', 'fld', 'arm'].filter(k => Math.abs(num(q[k]) - p.ratings[k]) > 0.5); return { name: p.name, powStart: p.ratings.pow, powWith: Math.round(num(q.pow) * 10) / 10, powWithout: Math.round(num(r.pow) * 10) / 10, othersChangedWith: others, othersChangedWithout: ['con', 'eye', 'spd', 'fld'].filter(k => Math.abs(num(r[k]) - p.ratings[k]) > 0.5), stillFarm: X.N.L.teams.T.fb.includes(p.id) }; });
  const pchk = fp.map(p => { const q = X.N.L.players[p.id]; return { name: p.name, ctlStart: p.ratings.ctl, ctlWith: Math.round(num(q.ctl) * 10) / 10, staChanged: Math.abs(num(q.sta) - p.ratings.sta) > 0.5, brkChanged: Math.abs(num(q.brk) - p.ratings.brk) > 0.5 }; });
  rec('DEV-FARMFOCUS', fc.ok && !bad.ok && chk.length > 0 && chk.filter(c => c.stillFarm).every(c => c.othersChangedWith.length === 0 && c.powWith > c.powStart) && pchk.every(c => !c.staChanged && !c.brkChanged), { note: `二軍の若手（26歳以下）の10日ごとの成長（ゲームの kmDaily）は、重点の能力だけに入る（${D}日）。設定なしの回では、ほかの能力も伸びる。投手に打者の能力を重点にすると理由つきで拒否`, batters: chk, pitchers: pchk, rejected: bad.error });
  // ---- 3. 年度の切り替えの成長：重点の能力が上がった分は1.3倍（同じ乱数で、重点ありとなしを比べる） ----
  const H = load(hdir, A); const yr = H.ev(`(()=>{ const N = CUR_N, my = tmMyTeam(N), T = N.L.teams[my]; const ids = [...T.bat, ...T.fb].filter(id => N.L.players[id] && num(N.L.players[id].age) <= 23 && N.L.players[id].pos !== 'P'); const out = [];
    for (const id of ids.slice(0, 4)) { const p = N.L.players[id], keep = JSON.stringify(p), st = window.__rng.getState(), C = hlDevStore(N);
      C.focus[id] = 'pow'; const v0 = num(p.pow); ageDevelop(p); const withF = Object.fromEntries(${JSON.stringify(RAT)}.map(k => [k, num(p[k])]));
      Object.assign(p, JSON.parse(keep)); window.__rng.setState(st); delete C.focus[id]; ageDevelop(p); const noF = Object.fromEntries(${JSON.stringify(RAT)}.map(k => [k, num(p[k])])); Object.assign(p, JSON.parse(keep));
      out.push({ id, n: p.n, pow0: v0, powWith: withF.pow, powWithout: noF.pow, othersSame: ${JSON.stringify(RAT)}.filter(k => k !== 'pow').every(k => Math.abs(withF[k] - noF[k]) < 1e-9) }); } return out; })()`);
  const yok = yr.filter(r => r.powWithout > r.pow0), ygood = yok.filter(r => Math.abs((r.powWith - r.pow0) - 1.3 * (r.powWithout - r.pow0)) < 1e-6 || r.powWith >= 95);
  rec('DEV-YEAR', yr.length > 0 && yr.every(r => r.othersSame) && ygood.length === yok.length && yr.filter(r => r.powWithout <= r.pow0).every(r => r.powWith === r.powWithout), { note: '年度の切り替えの成長（ゲームの ageDevelop・同じ乱数の状態で比べる）：重点の能力が上がった分は1.3倍、下がったときはそのまま、ほかの能力は同じ', rows: yr });
  // ---- 4. キャンプ：テーマを決めていない選手は重点の能力がテーマ。決めた選手は監督の決めたテーマ ----
  const cp1 = run(['camp', '--save', A, '--player', fb[0].id]); const pl = run(['camp', '--save', A, '--plan', fb[0].id, '--phase', 'sc', '--group', 'young', '--theme', 'con']); const cp2 = run(['camp', '--save', A, '--player', fb[0].id]);
  rec('DEV-CAMP', cp1.ok && Object.values(cp1.preview).every(x => x && x.th === 'pow') && pl.ok && cp2.preview.sc.th === 'con' && cp2.preview.sc.g === 'young' && cp2.preview.ac.th === 'pow', { note: 'キャンプ（ゲームの ocpPlan）：テーマを決めていない選手は重点の能力（pow）がテーマ。春季キャンプで区分 young・テーマ con を決めると、その段階はそのテーマ（ほかの段階は重点のまま）。キャンプの伸びはゲームの ocpTrain', before: cp1.preview, after: cp2.preview });
  // ---- 5. 春季キャンプの方針：開幕の前に年1回。選ぶと、ゲームの kmCampApply で能力が伸びる ----
  const P0 = path.join(wdir, 'p', 'cur.json'); fs.mkdirSync(path.dirname(P0), { recursive: true }); run(['init', '--save', P0, '--team', 'T', '--year', '1995', '--games', '130', '--seed', '7']);
  const r0 = JSON.parse(fs.readFileSync(P0, 'utf8')).state.npb; const sumBat = N => N.L.teams.T.bat.reduce((s, id) => s + num(N.L.players[id].con) + num(N.L.players[id].pow), 0);
  const cpol = run(['camp', '--save', P0, '--policy', 'bat']); const r1 = JSON.parse(fs.readFileSync(P0, 'utf8')).state.npb; const again = run(['camp', '--save', P0, '--policy', 'pit']);
  rec('DEV-POLICY', cpol.ok && cpol.actions[0].result.players > 0 && sumBat(r1) > sumBat(r0) && r1.mgr.camp && r1.mgr.camp.k === 'bat' && !again.ok, { note: '春季キャンプの方針（打撃強化）：開幕の前に年1回。選ぶと、ゲームのキャンプの処理（kmCampApply・CPU球団も方針を選ぶ）で一軍の野手のミート・パワーが伸びる。2回目は理由つきで拒否', players: cpol.actions && cpol.actions[0].result, batSum: [Math.round(sumBat(r0)), Math.round(sumBat(r1))], again: again.error });
  // ---- 6. 二軍の出場の方針：若手優先とベテラン優先で、二軍の試合に出る選手の年齢がかわる ----
  const F1 = cpf(apr, path.join(wdir, 'f1', 'cur.json')), F2 = cpf(apr, path.join(wdir, 'f2', 'cur.json')); run(['dev', '--save', F1, '--farm', 'young']); run(['dev', '--save', F2, '--farm', 'veteran']);
  const farmG = (Z, from) => { const H0 = load(hdir, from), base = {}; for (const id of Z.N.L.teams.T.fb) { try { base[id] = (H0.ev('farmB')(H0._N().S, id) || [])[0] || 0; } catch (e) { base[id] = 0; } } let y = 0, o = 0; for (const id of Z.N.L.teams.T.fb) { const p = Z.N.L.players[id]; if (!p) continue; let g = 0; try { g = ((Z.H.ev('farmB')(Z.N.S, id) || [])[0] || 0) - (base[id] || 0); } catch (e) { } if (num(p.age) <= 24) y += g; if (num(p.age) >= 28) o += g; } return { young24: y, veteran28: o }; };
  const Z1 = play(hdir, F1, 10), Z2 = play(hdir, F2, 10), g1 = farmG(Z1, F1), g2 = farmG(Z2, F2);
  rec('DEV-FARM', g1.young24 > g2.young24 && g2.veteran28 > g1.veteran28, { note: '二軍の出場の方針（ゲームの farmGame の出場の選び方に足す）：若手優先では24歳以下、ベテラン優先では28歳以上の二軍の試合の出場が多い（10日）。出場は能力の成長には使われない（ゲームの決まり）', young: g1, veteran: g2 });
  // ---- 7. 三軍・秋季リーグ ----
  const t3 = run(['levels', '--save', A, '--third', 'on']); const mv = run(['levels', '--save', A, '--to3', fb[1] ? fb[1].id : fb[0].id]); const lv = run(['levels', '--save', A]);
  const young = dv.players.filter(p => p.age <= 24).slice(0, 3).map(p => p.id); const fl = run(['levels', '--save', A, '--fall', 'ph', '--ids', young.join(',')]); const lv2 = run(['levels', '--save', A]); const old = dv.players.find(p => p.age >= 30); const flBad = run(['levels', '--save', A, '--fall', 'ph', '--ids', old.id]);
  const ph = (lv2.fallLeagues || []).find(f => f.kind === 'ph');
  rec('DEV-LEVELS', t3.ok && mv.ok && lv.thirdTeam.on && lv.thirdTeam.members.length === 1 && fl.ok && ph && ph.manual && ph.picks.map(p => p.id).join() === young.join() && !flBad.ok, { note: '三軍を置いて選手を移す（ゲームの offT3Set・offT3Move）。秋季リーグ（フェニックス・リーグ）に出す選手を決める（ゲームの画面と同じ：27歳以下の日本人選手・上限まで）。条件に合わない選手は理由つきで拒否', third: lv.thirdTeam, fall: ph && ph.picks.map(p => p.name), rejected: flBad.error });
  fs.writeFileSync(path.join(wdir, 'done.txt'), 'ok'); process.exit(0);
})().catch(e => { fs.writeSync(2, String(e && e.stack || e) + '\n'); fs.writeFileSync(outF + '.err', String(e && e.stack || e)); process.exit(1); });
function num(v, d = 0) { const x = Number(v); return Number.isFinite(x) ? x : d; }
