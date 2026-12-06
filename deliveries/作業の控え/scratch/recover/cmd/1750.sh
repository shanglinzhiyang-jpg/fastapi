kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; ls $S/work/s3/f_hla3/; cat > $S/harness/s3_a3diag.js <<'EOF'
// 診断（判定はしない）：s3_hl_a3 の A-3h で、状態・乱数・時計は同じなのに getPhysicsSummary の答えだけがちがった。どの欄がちがうかを書く。2026-12-06 20:25。
// node s3_a3diag.js <headless> <s3_hl_a3 の作業フォルダ> <out.json> [seed=41]
// X：無効なセーブ → advanceGames 1（止まる）→ setPhysicsMode M → advanceGames 1。Y：有効なセーブ → setPhysicsMode M → advanceGames 1（s3_hl_a3 と同じ）。
// 加えて Z：有効なセーブ → advanceGames 1 を「止まる回」の代わりに getPhysicsStatus だけ呼ぶ → setPhysicsMode M → advanceGames 1（読むだけの命令で変わるかの対照）。
const fs = require('fs'), path = require('path');
const [hd, wdir, outF, seedA] = process.argv.slice(2), SEED = +(seedA || 41);
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const mk = () => new DotHeadless({ seed: SEED, quiet: true }); const run = (H, c, a) => H.run({ command: c, args: a || {} });
const body = r => { if (!r || typeof r !== 'object') return r; const { ms, requestId, ...x } = r; return x; };
const diff = (a, b, p = '', out = []) => { if (out.length > 40) return out; if (JSON.stringify(a) === JSON.stringify(b)) return out;
  if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], p + '.' + k, out); return out; }
  out.push([p, JSON.stringify(a === undefined ? '(なし)' : a).slice(0, 300), JSON.stringify(b === undefined ? '(なし)' : b).slice(0, 300)]); return out; };
(async () => {
  const W = path.resolve(wdir), V = [['physics-v9', W + '/base_legacy.json', W + '/bad_v9.json'], ['版 bp-9.9', W + '/base_p1.json', W + '/bad_ver.json']], R = { hd: path.basename(hd), cases: [] };
  for (const [label, good, badF] of V) for (const M of ['legacy', 'shadow', 'physics-v1']) {
    const X = mk(); await run(X, 'loadSave', { path: badF }); const xs0 = body(await run(X, 'getPhysicsSummary')); const a1 = await run(X, 'advanceGames', { n: 1 }); const xs1 = body(await run(X, 'getPhysicsSummary'));
    await run(X, 'setPhysicsMode', { mode: M }); const xs2 = body(await run(X, 'getPhysicsSummary')); await run(X, 'advanceGames', { n: 1 }); const xe = body(await run(X, 'getPhysicsSummary')); const xst = body(await run(X, 'getPhysicsStatus'));
    const Y = mk(); await run(Y, 'loadSave', { path: good }); const ys0 = body(await run(Y, 'getPhysicsSummary')); await run(Y, 'setPhysicsMode', { mode: M }); const ys2 = body(await run(Y, 'getPhysicsSummary')); await run(Y, 'advanceGames', { n: 1 }); const ye = body(await run(Y, 'getPhysicsSummary')); const yst = body(await run(Y, 'getPhysicsStatus'));
    const c = { label, M, stop: a1.ok === false ? (a1.error && a1.error.code) : 'NOT_STOPPED', afterLoad: diff(xs0, ys0), afterStop: diff(xs1, ys0), afterSelect: diff(xs2, ys2), end: diff(xe, ye), status: diff(xst, yst), keys: Object.keys(xe || {}) };
    R.cases.push(c); console.log(label, '→', M, 'end の差', JSON.stringify(c.end).slice(0, 900)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); }
  console.log('DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
EOF
node --check $S/harness/s3_a3diag.js && cd $S/harness && setsid nohup bash -c "echo \"==> a3diag \$(date +%T)\"; bash heavy.sh hl timeout 1800 node s3_a3diag.js ../headless146 ../work/s3/f_hla3 $S/out/r101f/attr/s3_a3diag.json > $S/out/r101f/attr/s3_a3diag.log 2>&1; echo \"EXIT a3diag \$?\"; echo LANE_A3D_DONE" > $S/out/r101f/laneA3D.out 2>&1 < /dev/null & sleep 2; cat $S/out/r101f/laneA3D.out