// 修正45：前の版（headless109）のセーブを直した版（headless110）で読み、二軍の試合が続くか・休みの決まりが効くか。node fsv_hl.js <old> <new> <out.json>
const path = require('path'), fs = require('fs');
const [oldD, newD, outF] = process.argv.slice(2), R = [], T = (id, d, ok, v) => { R.push({ id, ok: !!ok }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id} ${d} ${JSON.stringify(v).slice(0, 600)}`); };
const num = v => { v = Number(v); return Number.isFinite(v) ? v : 0; };
const farmSum = N => { const F = N.S.farm || {}; let g = 0, ip = 0; for (const f of Object.values(F)) if (f && f.p) { g += num(f.p[0]); ip += num(f.p[5]); } return { g, ip }; };
(async () => {
  const sv = path.resolve(path.dirname(outF), 'fsv_old.save.json');
  const A = new (require(path.resolve(oldD) + '/headless-api.js').DotHeadless)({ seed: 7, quiet: true });
  let r = await A.run({ command: 'newSeason', args: { team: 'S' } }); if (!r.ok) throw new Error('newSeason ' + JSON.stringify(r).slice(0, 200));
  r = await A.run({ command: 'advanceMonth' }); r = await A.run({ command: 'advanceMonth' });
  const NA = A._N(), oldHas = 'fsRest' in NA.S, fsA = farmSum(NA), doneA = NA.S.done;
  r = await A.run({ command: 'exportSave', args: { path: sv } }); T('FSV-01', '前の版でセーブを書き出せる（前の版のシーズンには fsRest がない）', r.ok && !oldHas, { ok: r.ok, oldHas, doneA, fsA });
  const B = new (require(path.resolve(newD) + '/headless-api.js').DotHeadless)({ seed: 7, quiet: true });
  r = await B.run({ command: 'loadSave', args: { path: sv } }); const NB = B._N(), fsB0 = farmSum(NB);
  T('FSV-02', '直した版で前の版のセーブを読める。二軍の登板数・投球回の合計はセーブのまま', r.ok && NB.S.done === doneA && fsB0.g === fsA.g && fsB0.ip === fsA.ip, { ok: r.ok, done: NB.S.done, fsB0 });
  r = await B.run({ command: 'advanceMonth' }); const NB2 = B._N(), fsB1 = farmSum(NB2), rest = NB2.S.fsRest || {}, nRest = Object.keys(rest).length;
  T('FSV-03', '読んだあと1か月進められる（エラーなし）。二軍の試合が続き、休みの記録（fsRest）ができる', r.ok && NB2.S.done > doneA && fsB1.g > fsB0.g && nRest > 0, { ok: r.ok, err: r.ok ? null : JSON.stringify(r).slice(0, 300), done: NB2.S.done, fsB1, nRest });
  // 休みの決まり：fsRest に記録された同じ日（k）の翌日に、30球以上投げた投手が続けて投げていないか（記録の形から確かめられる範囲：連投の数 q[2] が 3 以上の投手がいない）
  const tooMany = Object.entries(rest).filter(([id, q]) => num(q[2]) >= 3).length;
  T('FSV-04', '二軍で3日続けて投げた投手がいない（休みの決まり）', tooMany === 0, { tooMany, sample: Object.entries(rest).slice(0, 3) });
  const sv2 = path.resolve(path.dirname(outF), 'fsv_new.save.json'); r = await B.run({ command: 'exportSave', args: { path: sv2 } });
  const C = new (require(path.resolve(newD) + '/headless-api.js').DotHeadless)({ seed: 7, quiet: true }); const r2 = await C.run({ command: 'loadSave', args: { path: sv2 } });
  T('FSV-05', '直した版のセーブ（fsRest 入り）を書き出して読みなおすと、fsRest が同じ', r.ok && r2.ok && JSON.stringify(C._N().S.fsRest) === JSON.stringify(rest), { ok: r.ok, ok2: r2.ok, n: Object.keys(C._N().S.fsRest || {}).length });
  fs.writeFileSync(outF, JSON.stringify(R, null, 1)); console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
