kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/harness/s3_g9.js <<'EOF'
// S3 の直し G-9 の試験（ブラウザ）：監督の1週間で、ホストの1日の2回目の毎日の処理（最後の HOOKS）でエラー → 1日の取り消し。
//   取り消したあと（600ms 待つ）の 1035 の詳しい記録の一覧の保存の状態（ai1035Arc.g[].[k,st]）が、同じカレンダーの日数を押した対照と同じか。
//   s3_review_br.js の G-9 と同じ手順・同じ比べ方（PAGE と状態の作り方は s3_review_br.js から読む）。加えて、直した版で window.__ARCREL_OFF を立てた回（直す前と同じ動きのはず）。
// node s3_g9.js <html直す前> <html直した版> <シーズン中の監督の状態.json> <out.json> [modes]
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const [htmlA, htmlB, physF, outF, modesA] = process.argv.slice(2);
const MODES = (modesA || 'legacy,shadow,physics-v1').split(',');
const src = fs.readFileSync(path.join(__dirname, 's3_review_br.js'), 'utf8');
const PAGE = src.slice(src.indexOf('const PAGE = `') + 14, src.indexOf('};`;', src.indexOf('const PAGE = `')) + 2);
const R = { before: path.basename(htmlA), after: path.basename(htmlB), checks: [] };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 600)); put(); };
async function boot(file) {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300)));
  await p.addInitScript(() => { let x = 1; window.__rcnt = 0; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; };
    window.__rget = () => x; window.__reseed('boot61'); Math.random = () => { window.__rcnt++; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200); await p.evaluate(PAGE); return { b, p, errs };
}
const E = (B, f, a) => B.p.evaluate(f, a);
const variant = (j, f) => { const o = JSON.parse(j); const N = (o.state || o).npb; f(N); return JSON.stringify(o.state || o); };
(async () => {
  const physJ = fs.readFileSync(physF, 'utf8');
  for (const M of MODES) {
    for (const [VN, html, off] of [['直した版', htmlB, false], ['直した版・__ARCREL_OFF', htmlB, true], ['直す前の版', htmlA, false]]) {
      const B = await boot(html), tag = `[${M}] ${VN}`;
      const ver = await E(B, () => ({ bp2: window.__tmEval('BP2_VER').model, bp4: window.__tmEval('BP4_VER').model, arc: (() => { try { return window.__tmEval('ARCREL_VER'); } catch (e) { return null; } })() }));
      const ST = variant(physJ, N => { delete N.bpExtras; if (M === 'legacy') { delete N.bpMode; delete N.bpModeVer; } else { N.bpMode = M; N.bpModeVer = M === 'physics-v1' ? ver.bp4 : ver.bp2; } });
      if (off) await E(B, () => { window.__ARCREL_OFF = 1; });
      await E(B, j => window.__g.open(j), ST); const cal0 = await E(B, () => window.__g.cal()); const arc0 = await E(B, () => window.__g.arc());
      await E(B, x => window.__g.inject(x[0], x[1]), ['HOOK:last', 2]);
      const r = await E(B, d => window.__g.press('g3', d, true), 7); const fired = await E(B, () => window.__g.injEnd()); await B.p.waitForTimeout(600);
      const arcE = await E(B, () => window.__g.arc()), pDays = Math.round((await E(B, () => window.__g.cal())) - cal0);
      const info = await E(B, () => { try { return window.__tmEval('arcrelInfo')(); } catch (e) { return null; } });
      await E(B, j => window.__g.open(j), ST); if (pDays > 0) { await E(B, d => window.__g.press('g3', d, true), pDays); await B.p.waitForTimeout(600); }
      const arcC = await E(B, () => window.__g.arc());
      const same = JSON.stringify(arcE) === JSON.stringify(arcC);
      const v = { fired, pDays, said: r.said, arc0: arc0 && arc0.length, nErr: arcE && arcE.length, nCtl: arcC && arcC.length, stErr: arcE && [...new Set(arcE.map(x => x[1]))], stCtl: arcC && [...new Set(arcC.map(x => x[1]))], firstDiff: arcE && arcC ? arcE.findIndex((x, i) => JSON.stringify(x) !== JSON.stringify(arcC[i])) : null, arcrel: info, errs: B.errs.slice(0, 3) };
      // 直した版：エラーが起き（fired 1）、日が進み（pDays>0、対照が意味をもつ）、一覧が対照と同じ。__ARCREL_OFF と直す前の版は記録だけ（INFO）
      C(`G-9${tag}`, '取り消しのあとの ai1035Arc.g[].[k,st] が対照と同じ', VN === '直した版' ? (fired === 1 && pDays > 0 && same && v.nErr > 0) : null, v);
      await B.b.close();
    }
  }
  console.log('DONE');
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); put(); process.exit(1); });
EOF
node --check $S/harness/s3_g9.js && echo ok; grep -n "review_br" $S/out/r101z3/laneB6.sh | head