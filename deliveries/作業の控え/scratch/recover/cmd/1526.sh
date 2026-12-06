kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; grep -n "^const IT\|^const LEFT\|^const lite\|^const hb\|^const cmp" s3_a1xdiag.js | cut -c1-120; T=$(date '+%Y-%m-%d %H:%M'); { echo "// S3 の診断（判定はしない）：s3_browser の B-4（エンジンの中で受けとめた点が O57x と同じか）の不合格「一時記憶」の中身。${T}。s3_wkdiag.js の頭（s3_browser 版5 の道具）をそのまま使う。"; echo "// node s3_b4diag.js <html O57x> <html O57z3> <physics-v1 の状態.json> <out.json> <s3_browser.json（点の一覧を読む）>"; echo "// S3 は写し（hmVolatile）に K68_BUF・KMB を足した（2.2・審査 R3/R5）。O57x の写しにはこの2つが無いので、そのまま比べると必ずちがう。2つを除いた比べと、除かない比べの両方を記録する。"; sed -n 3,91p s3_wkdiag.js | sed 1d; cat <<'EOF'
const PTF = process.argv[6];
const S3K = v => { try { const o = JSON.parse(v); if (o && typeof o === 'object') { delete o.K68_BUF; delete o.KMB; } return o; } catch (e) { return v; } };
(async () => {
  const physJ = fs.readFileSync(physF, 'utf8'); const pr = JSON.parse(fs.readFileSync(PTF, 'utf8')); const out = { a: path.basename(htmlA), b: path.basename(htmlB), pts: {}, res: {} };
  const vb = await boot(htmlB); const ver = await vb.p.evaluate(() => ({ bp2: window.__tmEval('BP2_VER').model })); await vb.b.close();
  const ST = { 'physics-v1': variant(physJ, N => { delete N.bpExtras; }), shadow: variant(physJ, N => { N.bpMode = 'shadow'; N.bpModeVer = ver.bp2; delete N.bpExtras; }), legacy: variant(physJ, N => { delete N.bpMode; delete N.bpModeVer; delete N.bpExtras; }) };
  const snaps = {};
  for (const [lab, html] of [['A', htmlA], ['B', htmlB]]) { const B = await boot(html); await ARM(B); const p = B.p;
    for (const M of MODES) { const run = (pr.runs || {})[M] || {}; const pts = [...(run.non || []).map(x => ['d', x.K]), ...(run.nonW || []).map(x => ['w', x.K])]; out.pts[M] = pts;
      for (const [k, K] of pts) { await OPEN(B, ST[M]); const r = k === 'd' ? await p.evaluate(a => window.__s3.day('b1', a), K) : await p.evaluate(a => window.__s3.week('w1', a, 7), K); const s = await p.evaluate(() => window.__s3.snap());
        snaps[[lab, M, k, K].join('|')] = { it: IT(s), vol: s.vol, bpm: hb(s.bpm), rng: s.rng, day: s.day, left: LEFT(s), draws: r.draws }; console.log(lab, M, k, K, s.day, r.draws); } }
    await B.b.close(); }
  for (const M of MODES) { out.res[M] = [];
    for (const [k, K] of out.pts[M]) { const a = snaps[['A', M, k, K].join('|')], b = snaps[['B', M, k, K].join('|')]; const d = sameItems(a.it, b.it);
      const volFull = a.vol === b.vol, vA = S3K(a.vol), vB = S3K(b.vol), volNoS3 = JSON.stringify(vA) === JSON.stringify(vB);
      out.res[M].push({ k, K, items: d, volFull, volNoS3, volPaths: volNoS3 ? [] : _dp(vA, vB, 15), s3keysB: (() => { try { const o = JSON.parse(b.vol); return { K68_BUF: (o.K68_BUF || []).length, KMB: o.KMB }; } catch (e) { return null; } })(), bpm: a.bpm === b.bpm, rng: a.rng === b.rng, day: [a.day, b.day], draws: [a.draws, b.draws], left: [a.left, b.left] }); }
    console.log(M, JSON.stringify(out.res[M]).slice(0, 1500)); fs.writeFileSync(outF, JSON.stringify(out, null, 1)); }
  console.log('DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
EOF
} > s3_b4diag.js; node --check s3_b4diag.js && echo OK; grep -c "^const IT\|^const LEFT" s3_b4diag.js