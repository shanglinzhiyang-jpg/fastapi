kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/harness/ci4_k34.js <<'EOF'
// CI4 第1段 K-3・K-4（ヘッドレス、本物の記録 1シーズン分のセーブ）
// K-4 の1回分：node ci4_k34.js k4 <headlessDir> <save> <out.json>   … 既存の読む命令の出力のハッシュ（CI4 あり・なしで比べる）
// K-3：        node ci4_k34.js k3 <headlessDir(CI4 あり)> <save> <out.json> … 新しい読む命令を 100 回ずつ。状態・乱数・時計・セーブの文字が変わらない。返した値を書きかえても内部が変わらない
// 比べる：     node ci4_k34.js cmp <out.json> <k4_with.json> <k4_without.json> <k3.json>
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const [cmd] = process.argv.slice(2);
const boot = async (hd, save) => { const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); const H = new DotHeadless({ seed: 41, quiet: true }); const r = await H.run({ command: 'loadSave', args: { path: path.resolve(save) } }); if (r.ok === false) throw new Error('loadSave ' + JSON.stringify(r.error)); return H; };
const fp = H => ({ save: hash(H.saveText()), rng: String(H._rngState()), clock: String(H.w.__detGet ? H.w.__detGet() : null) });
// 出力の中の、実行のたびに変わる時間の欄（ms・elapsed など）は比べない（ヘッドレスは時計を固定するが、生の時計で測る欄があるため）
const stable = o => JSON.stringify(o, (k, v) => (k === 'ms' || k === 'elapsedMs' || k === 'tookMs') ? undefined : v);
const K4CMDS = [['getPitchLog', {}], ['getPitchLog', { team: 'G' }], ['searchPitches', {}], ['searchPitches', { team: 'G', limit: 200 }], ['getCatcherAnalysis', {}], ['getSplits', {}], ['getRecent', {}], ['getGameHighlights', {}], ['getState', {}], ['getTeamStats', {}]];
const K3CMDS = [['getLeadDictionary', {}], ['getReasonAudit', {}], ['getReasonAudit', { detail: true }], ['getCenterStats', { by: 'team' }], ['getCenterStats', { by: 'count' }], ['getCountTable', {}], ['getBatteryTable', { kind: 'C' }], ['getBatteryTable', { kind: 'P' }], ['getBatteryTable', { kind: 'X' }], ['getBatteryTable', { kind: 'T' }]];
(async () => {
  if (cmd === 'k4') {
    const [, hd, save, outF] = process.argv.slice(2); const H = await boot(hd, save); const f0 = fp(H), out = { hd: path.basename(hd), f0, cmds: {} };
    for (const [c, a] of K4CMDS) { const r = await H.run({ command: c, args: a }); out.cmds[c + JSON.stringify(a)] = { ok: r.ok !== false, err: r.error ? (r.error.code || String(r.error)) : null, h: hash(stable(r)), len: stable(r).length }; }
    out.f1 = fp(H); out.roChanged = H.roChanged || 0; fs.writeFileSync(outF, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out).slice(0, 2000)); process.exit(0);
  }
  if (cmd === 'k3') {
    const [, hd, save, outF] = process.argv.slice(2); const H = await boot(hd, save); const f0 = fp(H), out = { hd: path.basename(hd), f0, cmds: {} };
    for (const [c, a] of K3CMDS) {
      const k = c + JSON.stringify(a), r0 = await H.run({ command: c, args: a }), h0 = hash(stable(r0)); let same = 0, t0 = Date.now(), maxMs = 0;
      // 返した値を書きかえる（配列・物を壊す）
      const wreck = o => { if (!o || typeof o !== 'object') return; for (const kk of Object.keys(o)) { const v = o[kk]; if (Array.isArray(v)) { v.length = 0; v.push('X'); } else if (v && typeof v === 'object') { wreck(v); o[kk + '_x'] = 1; } else o[kk] = 'X'; } };
      wreck(r0);
      for (let i = 0; i < 100; i++) { const t = Date.now(); const r = await H.run({ command: c, args: a }); maxMs = Math.max(maxMs, Date.now() - t); if (hash(stable(r)) === h0) same++; if (i % 25 === 0) wreck(r); }
      const f = fp(H); out.cmds[k] = { ok: r0.ok !== false, same100: same, avgMs: Math.round((Date.now() - t0) / 100), maxMs, fpSame: f.save === f0.save && f.rng === f0.rng && f.clock === f0.clock };
      console.log(k, JSON.stringify(out.cmds[k]));
    }
    out.f1 = fp(H); out.roChanged = H.roChanged || 0; fs.writeFileSync(outF, JSON.stringify(out, null, 1)); console.log('roChanged', out.roChanged); process.exit(0);
  }
  if (cmd === 'cmp') {
    const [, outF, aF, bF, k3F] = process.argv.slice(2); const A = JSON.parse(fs.readFileSync(aF, 'utf8')), B = JSON.parse(fs.readFileSync(bF, 'utf8')), K = JSON.parse(fs.readFileSync(k3F, 'utf8'));
    const R = { checks: [] }, C = (id, d, ok, v) => { R.checks.push({ id, d, st: ok ? 'PASS' : 'FAIL', v }); console.log(ok ? 'PASS' : 'FAIL', id, JSON.stringify(v).slice(0, 600)); };
    const diff = Object.keys(A.cmds).filter(k => !B.cmds[k] || A.cmds[k].h !== B.cmds[k].h || A.cmds[k].ok !== B.cmds[k].ok);
    C('K-4', '既存の読む命令の出力が CI4 あり・なしで同じ（' + Object.keys(A.cmds).length + ' 個）', diff.length === 0 && Object.values(A.cmds).every(x => x.ok), { diff, okAll: Object.values(A.cmds).every(x => x.ok), errs: Object.entries(A.cmds).filter(([, x]) => !x.ok).map(([k, x]) => [k, x.err]) });
    C('K-4b', '読みこんだ直後のセーブの文字・乱数・時計が CI4 あり・なしで同じ（K-5 のセーブのキーをふくむ）', A.f0.save === B.f0.save && A.f0.rng === B.f0.rng && A.f0.clock === B.f0.clock, { with: A.f0, without: B.f0 });
    const bad = Object.entries(K.cmds).filter(([, x]) => !(x.ok && x.same100 === 100 && x.fpSame));
    C('K-3', '新しい読む命令を 100 回ずつ（返した値を書きかえながら）：毎回同じ値・セーブの文字・乱数・時計が変わらない・roChanged 0', bad.length === 0 && K.roChanged === 0 && K.f1.save === K.f0.save, { bad, roChanged: K.roChanged, n: Object.keys(K.cmds).length });
    C('P-3', '新しい読む命令 1 回 1 秒以下（100 回の最大）', Object.values(K.cmds).every(x => x.maxMs <= 1000), Object.fromEntries(Object.entries(K.cmds).map(([k, x]) => [k, [x.avgMs, x.maxMs]])));
    const p = R.checks.filter(c => c.st === 'PASS').length; R.summary = { pass: p, fail: R.checks.length - p }; fs.writeFileSync(outF, JSON.stringify(R, null, 1)); console.log('SUMMARY pass', p, 'fail', R.checks.length - p);
  }
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
EOF
node --check $S/harness/ci4_k34.js && echo ok
cat > $S/out/ci4/k34.sh <<'EOF'
#!/bin/bash
# CI4 第1段 K-3・K-4・P-3：headless151c（O57zc2）と headless145（O57z2）、本物の記録（2004 巨人、守られた入力）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/ci4; SV=../work/ci4/in/real_2004_G_O57wa.json
node inputs_protect.js check > $O/k34_inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
for HD in headless151c headless145; do timeout 1800 bash heavy.sh hl node ci4_k34.js k4 ../$HD $SV $O/k4_$HD.json > $O/k4_$HD.log 2>&1; echo "EXIT k4 $HD $?"; done
timeout 3600 bash heavy.sh hl node ci4_k34.js k3 ../headless151c $SV $O/k3.json > $O/k3.log 2>&1; echo "EXIT k3 $?"
node ci4_k34.js cmp $O/k34.json $O/k4_headless151c.json $O/k4_headless145.json $O/k3.json > $O/k34_cmp.log 2>&1; echo "EXIT k34cmp $?"; grep SUMMARY $O/k34_cmp.log
echo K34_DONE $(date +%T)
EOF
echo written