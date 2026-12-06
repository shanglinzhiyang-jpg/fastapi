kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; F=$S/out/r101f; T=$(date '+%Y-%m-%d %H:%M'); cat > $S/harness/s3_hl_a3.js <<EOF
// 修正版 S3 の A-3（ヘッドレスの部分）。${T}。計画 3章 A-3「選びなおして再開（ブラウザ・ヘッドレス、legacy・shadow・physics-v1）：1日進み、同じセーブで最初からそのモードを選んだ回と同じ」の
// ヘッドレスの部分を、最終の版の試験で試していなかった（ブラウザは s3_browser の A-3 で済み）。基準は計画のまま。ブラウザの A-3 と同じく、物理の設定の項目そのもの（bpMode・bpModeVer・bpExtras と bpMode で始まる項目）は、選びなおしの記録が残るので比べから除き、除かない比べも記録する。
// node s3_hl_a3.js <headless> <workDir> <out.json> [seed=41]
// X：無効なセーブ（physics-v9／physics-v1 の版 bp-9.9）を読む → advanceGames 1（止まるはず）→ setPhysicsMode M → advanceGames 1
// Y：元の有効なセーブを読む → setPhysicsMode M → advanceGames 1
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hd, wdir, outF, seedA] = process.argv.slice(2), SEED = +(seedA || 41);
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const h = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o === undefined ? null : o)).digest('hex').slice(0, 16);
const R = []; const rec = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 600)); fs.writeFileSync(outF, JSON.stringify({ hd: path.basename(hd), seed: SEED, checks: R }, null, 1)); };
const mk = () => new DotHeadless({ seed: SEED, quiet: true }); const run = (H, c, a) => H.run({ command: c, args: a || {} });
const body = r => { if (!r || typeof r !== 'object') return r; const { ms, requestId, ...x } = r; return x; };
const noBp = st => { const s = JSON.parse(JSON.stringify(st)); const N = s.npb; if (N) for (const k of Object.keys(N)) if (/^bpMode|^bpExtras/.test(k)) delete N[k]; return s; };
const fin = async H => { const j = JSON.parse(H.saveText()); if (j.state && j.state.npb) delete j.state.npb.ilSave; const ps = await run(H, 'getPhysicsSummary'); return { day: j.state.day, all: h(j.state), noBp: h(noBp(j.state)), rng: j.meta.rng, clock: j.meta.clock, phys: h(body(ps)) }; };
(async () => {
  const mkBase = async (name, mode) => { const f = path.join(wdir, name + '.json'); const B = mk(); let r = await run(B, 'newSeason', { team: 'G' }); if (!r.ok) throw new Error('newSeason');
    if (mode !== 'legacy') { r = await run(B, 'setPhysicsMode', { mode }); if (!r.ok) throw new Error('mode'); } r = await run(B, 'advanceGames', { n: 2 }); if (!r.ok) throw new Error('adv'); r = await run(B, 'exportSave', { path: f }); if (!r.ok) throw new Error('export'); return f; };
  const bL = await mkBase('base_legacy', 'legacy'), bP = await mkBase('base_p1', 'physics-v1');
  const bad = (src, tag, f) => { const j = JSON.parse(fs.readFileSync(src, 'utf8')); f((j.state || j).npb); const p = path.join(wdir, 'bad_' + tag + '.json'); fs.writeFileSync(p, JSON.stringify(j)); return p; };
  const V = [['physics-v9', bL, bad(bL, 'v9', N => { N.bpMode = 'physics-v9'; })], ['版 bp-9.9', bP, bad(bP, 'ver', N => { N.bpModeVer = 'bp-9.9'; })]];
  for (const [label, good, badF] of V) for (const M of ['legacy', 'shadow', 'physics-v1']) {
    const X = mk(); const lx = await run(X, 'loadSave', { path: badF }); const x0 = await fin(X); const a1 = await run(X, 'advanceGames', { n: 1 }); const x1 = await fin(X); const sm = await run(X, 'setPhysicsMode', { mode: M }); const a2 = await run(X, 'advanceGames', { n: 1 }); const xe = await fin(X);
    const Y = mk(); const ly = await run(Y, 'loadSave', { path: good }); const smy = await run(Y, 'setPhysicsMode', { mode: M }); const b2 = await run(Y, 'advanceGames', { n: 1 }); const ye = await fin(Y);
    const ok = !!(lx.ok && a1.ok === false && JSON.stringify(x0) === JSON.stringify(x1) && sm.ok && a2.ok && ly.ok && smy.ok && b2.ok && xe.day === x0.day + 1 && xe.noBp === ye.noBp && xe.rng === ye.rng && xe.clock === ye.clock && xe.phys === ye.phys);
    rec(\`A-3h[\${label}→\${M}]\`, \`ヘッドレス：\${label} のセーブで advanceGames が止まったあと、setPhysicsMode \${M} を選びなおして1日進めると、元の有効なセーブで最初から \${M} を選んで1日進めた回と、状態（物理の設定の項目を除く）・乱数・時計・物理の記録が同じ\`, ok,
      { stop: { ok: a1.ok, code: a1.error && a1.error.code, unchanged: JSON.stringify(x0) === JSON.stringify(x1) }, reselect: sm.ok, adv: [a2.ok, b2.ok], day: [x0.day, xe.day, ye.day], noBp: [xe.noBp, ye.noBp], all: [xe.all, ye.all], rng: [xe.rng, ye.rng], clock: [xe.clock, ye.clock], phys: [xe.phys, ye.phys] }); }
  const f = R.filter(x => x.st === 'FAIL').length; console.log(\`SUMMARY pass \${R.length - f} fail \${f}\`); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); rec('A-3h-err', '道具のエラー', false, { err: String(e.stack).slice(0, 400) }); process.exit(1); });
EOF
node --check $S/harness/s3_hl_a3.js && echo OK; cat > $F/laneA3H.sh <<EOF
#!/bin/bash
# A-3 のヘッドレスの部分（足した試験。基準は計画のまま）。2026-12-06 $(date +%H:%M)。優先なし。
S=$S; cd \$S/harness
echo "==> s3_hl_a3 \$(date +%T)"; bash heavy.sh hl timeout 1800 node s3_hl_a3.js ../headless146 \$S/work/s3/f_hla3 $F/s3_hl_a3.json > $F/s3_hl_a3.log 2>&1; echo "EXIT s3_hl_a3 \$?"; grep -a SUMMARY $F/s3_hl_a3.log; echo "LANE_A3H_DONE \$(date +%T)"
EOF
cd $F && setsid nohup bash laneA3H.sh > laneA3H.out 2>&1 < /dev/null & sleep 1; cat $F/laneA3H.out