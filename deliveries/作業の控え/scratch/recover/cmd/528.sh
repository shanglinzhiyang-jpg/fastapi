kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; python3 - <<'EOF'
p='s3_fault_hl.js'; s=open(p).read()
a=s.index("  const CMD = { command: 'advanceGames', args: { n: 1 } };")
b=s.index("  rec(`C-SUM[${MODE}]`")
body='''  const CMDS = [{ nm: '1日', cmd: { command: 'advanceGames', args: { n: 1 } }, max: 8 }, { nm: '1週', cmd: { command: 'advanceGames', args: { n: 6 } }, max: 10 }];
  let nFatal = 0, nOk = 0, nNon = 0, nNonOk = 0; const fatalPts = [], nonPts = [], sumC = {};
  for (const CM of CMDS) { const CMD = CM.cmd;
  // 対照：エラーなし（数えるだけ）
  const C = new DA({ seed: SEED, quiet: true }); await C.run({ command: 'loadSave', args: { path: base } }); const A0 = arm(C, 0), spans = spansOn(C, A0.ctr);
  const t0 = Date.now(), cr = await C.run(CMD), cMs = Date.now() - t0; const cTotal = A0.ctr.n; A0.off(); const c1 = fin(C); sumC[CM.nm] = lite(c1);
  const sp = spans.filter(s => s.to >= s.from);
  rec(`C-0[${MODE}] ${CM.nm}`, `対照（${MODE}・${CM.nm}）：エラーなし。乱数を引いた数と、毎日の処理ごとの範囲`, cTotal > 0 && cr.ok ? null : false, { ok: cr.ok, ms: cMs, draws: cTotal, outside: cTotal - sp.reduce((a, s) => a + s.to - s.from + 1, 0), spans: sp.slice(0, 12).map(s => ({ ...s, name: HOOKNAME[s.hook] || s.hook })), nSpans: sp.length });
  // エラーの点：範囲ごとに最初・真ん中・最後。多いときは全体から等間隔に選ぶ（範囲の種類はすべて残す）
  let all = []; for (const s of sp) { const len = s.to - s.from + 1; for (const k of [...new Set([s.from, s.from + Math.floor(len / 2), s.to])]) all.push({ K: k, hook: s.hook, name: HOOKNAME[s.hook] || String(s.hook), day: s.day }); }
  let pts = all; if (all.length > CM.max) { const keep = new Map(); for (const p of all) if (!keep.has(p.hook)) keep.set(p.hook, p); const rest = all.filter(p => ![...keep.values()].includes(p)); const need = CM.max - keep.size; pts = [...keep.values()]; for (let i = 0; i < need && rest.length; i++) pts.push(rest[Math.floor((i + 0.5) * rest.length / need)]); pts = [...new Set(pts)].sort((x, y) => x.K - y.K); }
  for (const p of pts) {
    const H = new DA({ seed: SEED, quiet: true }); await H.run({ command: 'loadSave', args: { path: base } }); const s0 = fin(H); H.errors.length = 0; const A = arm(H, p.K);
    const r = await H.run(CMD); A.off(); const errs = H.errors.slice(0, 4).map(x => String(x).slice(0, 140)); const s1 = fin(H); const fatal = r.ok === false;
    let resumeDiff = null; if (fatal) { const r2 = await H.run(CMD); const s2 = fin(H); resumeDiff = r2.ok ? eqFin(s2, c1) : ['やりなおしが ok:false：' + (r2.error && r2.error.message)]; }
    const B = new DB({ seed: SEED, quiet: true }); await B.run({ command: 'loadSave', args: { path: base } }); const AB = arm(B, p.K); const rb = await B.run(CMD); AB.off(); const b1 = fin(B);
    const d = eqFin(s0, s1), id = `C-1[${MODE}] ${CM.nm} K=${p.K}`;
    if (fatal) { nFatal++; fatalPts.push({ ...p, cm: CM }); const pass = d.length === 0 && resumeDiff && resumeDiff.length === 0; if (pass) nOk++;
      rec(id, `${p.name}（${p.day}日目）の途中でエラー → 明示のエラー・命令の前と一致（C-1）・やりなおすと対照と同じ（C-3）`, pass, { code: r.error && r.error.code, msg: String(r.error && r.error.message).slice(0, 160), threw: A.ctr.threw, diffItems: d, diffKeys: d.length ? diffKeys(s0.st, s1.st) : [], resumeDiff, before: { ok: rb.ok, code: rb.error && rb.error.code, sameAsStart: eqFin(s0, b1).length === 0 } });
    } else { nNon++; nonPts.push({ ...p, cm: CM }); const dd = eqFin(s1, b1); if (!dd.length) nNonOk++;
      rec(id, `${p.name}（${p.day}日目）の途中でエラー → エンジンの中で受けとめて先へ進んだ（毎日の処理の外へ出ていない）。S2 の版と同じ結果か（B-4 と同じ考え）`, dd.length === 0, { threw: A.ctr.threw, ok: r.ok, sameAsBefore: dd.length === 0, diffItems: dd, beforeOk: rb.ok, logged: errs }); }
  }
  }
  // C-2：AI DIRECT（ヘッドレスの1日にエラーを仕こむ）。止まる点は「明示のエラー・ファイルが変わらない」、受けとめる点は「S2 の版の AI DIRECT と同じファイル」
  const { AiDirect: AiB } = require(path.resolve(hB) + '/ai-direct.js');
  const hookDay = (Cls) => { let ARM = 0; const P = Cls.prototype, _d = P._day; P._day = function () { if (ARM) { const K = ARM; ARM = 0; const f = this.w.__rng; let c = 0; f.tr = () => { if (++c === K) { f.tr = null; throw new Error('S3 試験のエラー（AI DIRECT）'); } }; } return _d.apply(this, arguments); }; return { set: k => { ARM = k; }, off: () => { P._day = _d; } }; };
  const one = fatalPts.filter(p => p.cm.nm === '1日'), oneN = nonPts.filter(p => p.cm.nm === '1日');
  const adPts = [...one.slice(0, 3).map(p => ({ ...p, f: 1 })), ...oneN.slice(0, 2).map(p => ({ ...p, f: 0 }))];
  const hkA = hookDay(DA), hkB = hookDay(DB);
  for (const p of adPts) { const run1 = async (Ad, hk, tag) => { const fd = path.join(wdir, 'ad_' + tag + p.K, 'cur.json'); fs.mkdirSync(path.dirname(fd), { recursive: true }); fs.copyFileSync(base, fd); const f0 = h(fs.readFileSync(fd)); hk.set(p.K); const x = await new Ad({ save: fd, mode: 'continuous', diag: () => { } }).run('advance', { save: fd, mode: 'continuous', days: 1, report: 'none' }); hk.set(0); return { x, f0, f1: h(fs.readFileSync(fd)) }; };
    const a = await run1(AiDirect, hkA, 'a'); if (p.f) rec(`C-2[${MODE}] K=${p.K}`, `AI DIRECT の advance 1日：${p.name}の途中でエラー → 明示のエラー・セーブのファイルが変わらない`, a.x.ok === false && a.f0 === a.f1, { ok: a.x.ok, code: a.x.error && a.x.error.code, msg: String(a.x.error && a.x.error.message || '').slice(0, 160), fileSame: a.f0 === a.f1 });
    else { const b = await run1(AiB, hkB, 'b'); rec(`C-2[${MODE}] K=${p.K}`, `AI DIRECT の advance 1日：${p.name}の途中でエラー（エンジンの中で受けとめる点）→ S2 の版と同じファイル`, a.x.ok === b.x.ok && a.f1 === b.f1, { ok: a.x.ok, beforeOk: b.x.ok, sameFile: a.f1 === b.f1 }); } }
  hkA.off(); hkB.off();
'''
s=s[:a]+body+s[b:]
s=s.replace("rec(`C-SUM[${MODE}]`, 'まとめ', null, { points: pts.length, fatal: nFatal, fatalPass: nOk, nonFatal: nNon, control: lite(c1), control2: lite(c2) });","rec(`C-SUM[${MODE}]`, 'まとめ', null, { fatal: nFatal, fatalPass: nOk, nonFatal: nNon, nonFatalSame: nNonOk, control: sumC });")
# remove old single-run lines left before (c0, spans etc.)? check
open(p,'w').write(s)
EOF
node --check s3_fault_hl.js && grep -n "pts.length\|c2)" s3_fault_hl.js | head