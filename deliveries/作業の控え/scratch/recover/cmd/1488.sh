kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; M=$(grep -n '^(async () => {' s3_browser.js | head -1 | cut -d: -f1); echo main at $M; head -n $((M-1)) s3_browser.js > s3_wkdiag.js; sed -i '1s#.*#// S3 の診断（判定はしない）：s3_browser の B-1「1週間」の不合格（取り消しのあとが、止まった日の頭の写しと「一時記憶」「全選手」でちがう）の中身。2026-12-06 18:55。s3_browser.js 版5 の道具をそのまま使う。#' s3_wkdiag.js; grep -n "require('./s3_lib.js')" s3_wkdiag.js | head -2; cat >> s3_wkdiag.js <<'EOF'
const { deepPaths: _dp } = require('./s3_lib.js');
const VJ = s => { try { return JSON.parse(s.vol); } catch (e) { return s.vol; } };
const dd = (a, b) => ({ items: cmp(a, b), state: _dp(NJ(a.json), NJ(b.json), 25), vol: _dp(VJ(a), VJ(b), 15) });
(async () => {
  const physJ = fs.readFileSync(physF, 'utf8'); const out = { html: path.basename(htmlB), cases: [] };
  const STJ = variant(physJ, N => { delete N.bpMode; delete N.bpModeVer; delete N.bpExtras; });
  const B = await boot(htmlB); await ARM(B); const p = B.p;
  // 対照の1週間（日ごとの頭の写し）
  await OPEN(B, STJ); const cal = () => p.evaluate(() => { const G = window.__game, d = window.__tmEval('dateOf')(G, G.state.day); return Date.UTC(d.year, d.month - 1, d.dom) / 864e5; });
  const cal0 = await cal();
  await p.evaluate(() => { window.__s3.days = []; window.__s3.pre = () => { window.__s3.days.push({ s: window.__s3.snapS(), c: window.__rcnt }); }; });
  const cw = await p.evaluate(() => window.__s3.week('w1', 0, 7)); const cwDays = await p.evaluate(() => { const d = window.__s3.days; window.__s3.pre = null; return d; }); const cwEnd = await p.evaluate(() => window.__s3.snap());
  out.ctl = { draws: cw.draws, days: cwDays.length, heads: cwDays.map(x => x.c), endDay: cwEnd.day };
  for (const K of (Ks || '1,2050').split(',').map(Number)) {
    await OPEN(B, STJ); await p.evaluate(() => { window.__s3.days = []; window.__s3.pre = () => { window.__s3.days.push({ s: window.__s3.snapS(), c: window.__rcnt }); }; });
    const r = await p.evaluate(k => window.__s3.week('w1', k, 7), K); const ds = await p.evaluate(() => { const d = window.__s3.days; window.__s3.pre = null; return d; }); const s1 = await p.evaluate(() => window.__s3.snap()); const calE = await cal();
    const di = ds.length - 1, sPre = ds[di].s, nextCtl = cwDays[di + 1] ? cwDays[di + 1].s : cwEnd;
    // 止めた所までの対照：同じ種で、進んだカレンダーの日数だけ「次の日へ」（バッチの終わりの処理を含む）
    const pDays = Math.round(calE - cal0); let ctlStop = null;
    if (pDays > 0) { await OPEN(B, STJ); await p.evaluate(d => window.__s3.week('w1', 0, d), pDays); ctlStop = await p.evaluate(() => window.__s3.snap()); }
    // やりなおし（s3_browser と同じ）
    await OPEN(B, STJ); const r3 = await p.evaluate(k => window.__s3.week('w1', k, 7), K); const s1b = await p.evaluate(() => window.__s3.snap());
    await p.evaluate(async (rng) => { window.__rset(rng); const G = window.__game, N = G.state.npb; window.__tmEval('soloAutoPrac')(G, N); G.soloNextDay(); G.morningNotes = []; }, cwDays[di].s.rng); const s2 = await p.evaluate(() => window.__s3.snap());
    const c = { K, di, said: r.said, pDays, days: [sPre.day, s1.day], s1VsPre: dd(sPre, s1), s1VsCtlStop: ctlStop ? dd(ctlStop, s1) : 'pDays 0（対照なし）', s1Repeat: cmp(s1, s1b), resumeVsNextCtl: dd(nextCtl, s2) };
    out.cases.push(c); console.log(JSON.stringify(c).slice(0, 3000)); fs.writeFileSync(outF, JSON.stringify(out, null, 1)); }
  await B.b.close(); console.log('DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
EOF
sed -i "s#^const \[htmlA, htmlB, physF, outF, modesA, maxA\] = process.argv.slice(2);#const [htmlA, htmlB, physF, outF, modesA, maxA, Ks] = process.argv.slice(2);#" s3_wkdiag.js; grep -n "process.argv.slice(2)" s3_wkdiag.js; node --check s3_wkdiag.js && echo OK