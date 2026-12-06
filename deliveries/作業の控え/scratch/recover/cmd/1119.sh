kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/harness/s3_g4b.js <<'EOF'
// S3：G-4（legacy）で tm.off.backup.at（セーブの移行の控え）が、エラー→やりなおしの回だけ 721530 になる理由を調べる（診断だけ）
// node s3_g4b.js <html> <開幕を待つ日の状態.json> <out.json>
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const [html, holdF, outF] = process.argv.slice(2);
const src = fs.readFileSync(path.join(__dirname, 's3_review_br.js'), 'utf8'), PAGE = src.slice(src.indexOf('const PAGE = `') + 14, src.indexOf('};`;', src.indexOf('const PAGE = `')) + 2);
(async () => {
  const o = JSON.parse(fs.readFileSync(holdF, 'utf8')), st0 = o.state || o, N0 = st0.npb; delete N0.bpExtras; delete N0.bpMode; delete N0.bpModeVer; const HS = JSON.stringify(st0);
  const raw = N0.tm && N0.tm.off ? { schema: N0.tm.off.schema, backup: N0.tm.off.backup || null } : null;
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await p.addInitScript(() => { let x = 1; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; }; window.__rget = () => x; window.__reseed('boot61'); Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200); await p.evaluate(PAGE);
  const E = (f, a) => p.evaluate(f, a);
  const rd = tag => E(tag => { const N = window.__game.state.npb, o = N.tm && N.tm.off; let snapSchema = null; try { const s = JSON.parse(window.__tmEval('bp4TxSnap')(window.__game).json); snapSchema = s.npb.tm && s.npb.tm.off ? [s.npb.tm.off.schema, s.npb.tm.off.backup && s.npb.tm.off.backup.at] : null; } catch (e) { snapSchema = 'err ' + e.message; }
    return { tag, schema: o ? o.schema : null, at: o && o.backup ? o.backup.at : null, migBefore: o && o.migLog && o.migLog.before ? o.migLog.before.at : null, S: !!N.S, tmOn0: (() => { try { return window.__tmEval('tmOn0')(); } catch (e) { return 'err'; } })(), snapSchema, day: window.__game.state.day, lastDay: N.lastDay }; }, tag);
  const out = { raw, steps: [] };
  // 対照
  await E(j => window.__g.open(j, true), HS); out.steps.push(await rd('control:open')); await E(() => window.__g.press('g4', 1, false)); out.steps.push(await rd('control:press'));
  // エラー→やりなおし
  await E(j => window.__g.open(j, true), HS); out.steps.push(await rd('err:open')); await E(x => window.__g.inject(x[0], x[1]), ['processDay', 1]); await E(() => window.__g.press('g4', 1, false)); await E(() => window.__g.injEnd()); out.steps.push(await rd('err:afterRollback'));
  await E(() => window.__g.press('g4', 1, false)); out.steps.push(await rd('err:resume'));
  // 監視：offMigrate を包んで、呼ばれた時と結果を記録
  await E(() => { window.__mig = []; window.__tmEval('(() => { const f = offMigrate; offMigrate = function (N) { const r = f.apply(this, arguments); if (r) window.__mig.push({ day: window.__game.state.day, S: !!N.S, at: N.tm.off.backup.at, stack: String(new Error().stack).split("\\n").slice(2, 6).join(" | ") }); return r; }; })()'); });
  await E(j => window.__g.open(j, true), HS); await E(x => window.__g.inject(x[0], x[1]), ['processDay', 1]); await E(() => window.__g.press('g4', 1, false)); await E(() => window.__g.injEnd()); await E(() => window.__g.press('g4', 1, false));
  out.migCalls = await E(() => window.__mig);
  fs.writeFileSync(outF, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1).slice(0, 4000)); await b.close();
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
EOF
cd $S/harness && timeout 1800 bash heavy.sh browser node s3_g4b.js ../out/dot-npb.O57z3.html $S/work/s3/g/hold.browser.json $S/out/r101z3/s3_g4b.json 2>&1 | tail -80 | cut -c1-400