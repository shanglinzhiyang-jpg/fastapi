kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; L=$(grep -n "^const variant" s3_review_br.js | cut -d: -f1); head -n $((L+6)) s3_review_br.js > s3_g4diag.js; sed -i '1s#.*#// S3 の診断（判定はしない）：review_br の G-4[shadow]（開幕を待つ日・processDay／playRoundR）で、エラーを外して押しなおしたあとのセーブが対照とどこでちがうか。2026-12-06 18:03。s3_review_br.js の前半（道具）をそのまま使う。#' s3_g4diag.js; cat >> s3_g4diag.js <<'EOF'
(async () => {
  const holdJ = fs.readFileSync(holdF, 'utf8'); const out = { runs: [] };
  const B0 = await boot(htmlB); const ver = await B0.p.evaluate(() => ({ bp2: window.__tmEval('BP2_VER').model, bp4: window.__tmEval('BP4_VER').model })); await B0.b.close();
  const mk = (j, M) => variant(j, N => { delete N.bpExtras; if (M === 'legacy') { delete N.bpMode; delete N.bpModeVer; } else { N.bpMode = M; N.bpModeVer = M === 'physics-v1' ? ver.bp4 : ver.bp2; } });
  for (const M of MODES) { const HS = mk(holdJ, M); const B = await boot(htmlB);
    // 対照を2回（同じ操作で同じになるか＝試験の再現性）
    const ctl = []; for (let i = 0; i < 2; i++) { await OPEN(B, HS, true); await E(B, () => window.__g.press('g4', 1, false)); ctl.push(await E(B, () => window.__g.snap())); }
    const rec = { M, ctlSelf: dk(ctl[0], ctl[1]), ctlSelfPaths: deepPaths(JSON.parse(ctl[0].json), JSON.parse(ctl[1].json), 20), cases: [] };
    for (const fn of ['processDay', 'playRoundR', 'deliverMorning']) {
      await OPEN(B, HS, true); const s0 = await E(B, () => window.__g.snap()); await E(B, x => window.__g.inject(x[0], x[1]), [fn, 1]); await E(B, () => window.__g.press('g4', 1, false)); const fired = await E(B, () => window.__g.injEnd());
      const s1 = await E(B, () => window.__g.snap()); await E(B, () => window.__g.press('g4', 1, false)); const s2 = await E(B, () => window.__g.snap());
      // 比べ：取り消し直後 s1 と開いた直後 s0、やりなおし s2 と対照 ctl[0]
      rec.cases.push({ fn, fired, rbKeys: dk(s0, s1), rbPaths: deepPaths(JSON.parse(s0.json), JSON.parse(s1.json), 20), resumeItems: cmp(s2, ctl[0]), resumeKeys: dk(s2, ctl[0]), resumePaths: deepPaths(JSON.parse(s2.json), JSON.parse(ctl[0].json), 30) });
      console.log(M, fn, JSON.stringify(rec.cases[rec.cases.length - 1]).slice(0, 1500)); }
    out.runs.push(rec); fs.writeFileSync(outF, JSON.stringify(out, null, 1)); await B.b.close(); }
  console.log('DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
EOF
sed -n "$((L+1)),$((L+6))p" s3_review_br.js | cut -c1-150; grep -n "const \[htmlA" s3_g4diag.js