kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/harness/ci4_k1.js <<'EOF'
// CI4 第1段 K-1：ヘッドレスで CI4 あり／なし（同じ版からモジュールだけ抜いたもの）× legacy・shadow・physics-v1 × 1シーズン（日本シリーズまで）、同じ種。
//   合格：セーブの文字（saveText＝状態＋乱数＋時計）・乱数・時計・全成績・1035 の記録（S.ai1035・recent）が一致。
// 1回分：node ci4_k1.js one <headlessDir> <mode> <out.json> [seed=31]
// 比べる：node ci4_k1.js cmp <out.json> <with_legacy.json> <without_legacy.json> <with_shadow.json> ... （あり・なしの組を順に）
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const [cmd] = process.argv.slice(2);
if (cmd === 'one') {
  const [, hd, mode, outF, seedA] = process.argv.slice(2); const seed = +(seedA || 31);
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  (async () => {
    const t0 = Date.now(), H = new DotHeadless({ seed, quiet: true }), log = [];
    const run = async (command, args) => { const r = await H.run({ command, args: args || {} }); log.push([command, r.ok !== false, r.error ? (r.error.code || r.error) : null]); if (r.ok === false) throw new Error(command + ' ' + JSON.stringify(r.error)); return r; };
    await run('newSeason', { team: 'G' });
    if (mode !== 'legacy') await run('setPhysicsMode', { mode });
    await run('finishSeason'); await run('finishPostseason');
    const N = H._N(), S = N.S, txt = H.saveText();
    const out = { hd: path.basename(hd), mode, seed, ms: Date.now() - t0, log, y: S.y, done: S.done, N: S.N, bpMode: N.bpMode || 'legacy',
      h: { save: hash(txt), saveLen: txt.length, rng: String(H._rngState()), clock: String(H.w.__detGet ? H.w.__detGet() : null),
        stats: hash(JSON.stringify([S.st, S.bs, S.ps, S.done])), players: hash(JSON.stringify(Object.values(N.L.players).map(p => [p.n, p.team, p.inj, p.con, p.pow, p.ctl]))),
        ai1035: hash(JSON.stringify(S.ai1035 || null)), recent: hash(JSON.stringify((S.ai1035 && S.ai1035.recent) || N.ai1035Recent || null)), plog: hash(JSON.stringify(N.plog || null)), keys: hash(JSON.stringify(Object.keys(N).sort())) },
      errors: (H.errors || []).slice(0, 10), roChanged: H.roChanged || 0 };
    fs.writeFileSync(outF, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out)); process.exit(0);
  })().catch(e => { console.error('ERR', e.stack); fs.writeFileSync(outF, JSON.stringify({ err: String(e.stack) })); process.exit(1); });
} else if (cmd === 'cmp') {
  const [, outF, ...fl] = process.argv.slice(2); const R = { pairs: [] }; let pass = 0, fail = 0;
  for (let i = 0; i < fl.length; i += 2) {
    const A = JSON.parse(fs.readFileSync(fl[i], 'utf8')), B = JSON.parse(fs.readFileSync(fl[i + 1], 'utf8'));
    const bad = A.err || B.err ? ['実行のエラー'] : Object.keys(A.h).filter(k => A.h[k] !== B.h[k]);
    const ok = !A.err && !B.err && bad.length === 0 && A.done === A.N && A.mode === B.mode && A.bpMode === B.bpMode;
    ok ? pass++ : fail++;
    R.pairs.push({ id: `K-1[${A.mode}]`, st: ok ? 'PASS' : 'FAIL', with: A.hd, without: B.hd, done: [A.done, B.done], N: A.N, bpMode: [A.bpMode, B.bpMode], diff: bad, ms: [A.ms, B.ms], save: [A.h && A.h.save, B.h && B.h.save], errs: [A.errors, B.errors], err: [A.err || null, B.err || null] });
    console.log(ok ? 'PASS' : 'FAIL', `K-1[${A.mode}]`, JSON.stringify(R.pairs[R.pairs.length - 1]).slice(0, 500));
  }
  R.summary = { pass, fail }; fs.writeFileSync(outF, JSON.stringify(R, null, 1)); console.log('SUMMARY pass', pass, 'fail', fail);
}
EOF
node --check $S/harness/ci4_k1.js && echo ok; grep -n "recent" $S/headless145/engine.js | grep -i "1035" | head -3 | cut -c1-200