kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; T=$(date '+%Y-%m-%d %H:%M'); { echo "// S3 の診断（判定はしない）：s3_browser の A-1x「プロ野球を開く（残りの日あり）」の不合格（全選手・セーブ全体の差、窓の文が空）の中身。${T}。s3_wkdiag.js の頭（s3_browser 版5 の道具）をそのまま使う。"; echo "// node s3_a1xdiag.js <htmlA（使わない）> <html> <physics-v1 の状態.json> <out.json>"; sed -n 2,91p s3_wkdiag.js | sed 1d; cat <<'EOF'
// ---- 主（診断）----
const scQ = () => { const G = window.__game; const sc = G.ui ? G.ui() : (G.stack || [])[G.stack.length - 1]; if (!sc) return { none: true, n: (G.stack || []).length };
  return { n: G.stack.length, name: sc.constructor && sc.constructor.name, queue: (sc.queue || []).map(q => String(q.title) + '：' + (q.text || []).join(' / ').slice(0, 260)), modal: sc.modal ? JSON.stringify(sc.modal).slice(0, 260) : null, notes: (G.morningNotes || []).map(t => String(t).slice(0, 200)) }; };
(async () => {
  const physJ = fs.readFileSync(physF, 'utf8'); const out = { html: path.basename(htmlB), cases: [] };
  const B = await boot(htmlB); await ARM(B); const p = B.p;
  const OPENM = async j => { await p.reload({ waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200); await p.evaluate(PAGE); if (B.armed) await p.evaluate(() => window.__s3.arm()); const r = await p.evaluate(x => window.__s3.openM(x), j);
    for (let i = 0; i < 60; i++) { const n = await p.evaluate(() => (window.__game.stack || []).length); if (n) break; await p.waitForTimeout(100); } await p.waitForTimeout(300); r.sc = await p.evaluate(`(${scQ.toString()})()`); return r; };
  const part = s => { const st = NJ(s.json), N = st.npb || {}; return { L: N.L, mgr: N.mgr, me: N.me }; };
  const VX = { 'legacy（有効・対照）': N => { delete N.bpMode; delete N.bpModeVer; delete N.bpExtras; }, 'physics-v9': N => { N.bpMode = 'physics-v9'; }, '版 bp-9.9': N => { N.bpMode = 'physics-v1'; N.bpModeVer = 'bp-9.9'; } };
  for (const [vk, vf] of Object.entries(VX)) {
    const jn = variant(physJ, vf), jp = variant(physJ, N => { vf(N); N.lastDay = Number(N.lastDay) - 1; });
    const on = await OPENM(jn); const sn = await p.evaluate(() => window.__s3.snap());
    const on2 = await OPENM(jn); const sn2 = await p.evaluate(() => window.__s3.snap());
    const op = await OPENM(jp); const sp = await p.evaluate(() => window.__s3.snap());
    const o = JSON.parse(sp.json); const lastP = o.npb ? o.npb.lastDay : null; if (o.npb) o.npb.lastDay = JSON.parse(sn.json).npb.lastDay; const spN = { ...sp, json: JSON.stringify(o) };
    const c = { vk, open: { noPend: { draws: on.draws, lastDay: on.lastDay, day: on.day, sc: on.sc, notes: on.notes, nNotes: on.nNotes }, pend: { draws: op.draws, lastDay: op.lastDay, lastDayInSave: lastP, day: op.day, sc: op.sc, notes: op.notes, nNotes: op.nNotes } },
      noPendSelf: { items: cmp(sn, sn2), paths: _dp(part(sn), part(sn2), 25) }, pendVsNoPend: { items: cmp(sn, spN), paths: _dp(part(sn), part(spN), 40), all: _dp(NJ(sn.json), NJ(spN.json), 40) } };
    out.cases.push(c); console.log(JSON.stringify(c).slice(0, 2500)); fs.writeFileSync(outF, JSON.stringify(out, null, 1)); }
  await B.b.close(); console.log('DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
EOF
} > s3_a1xdiag.js; node --check s3_a1xdiag.js && echo OK; grep -n "^const variant\|^const OPEN\|^const ARM\|^const dd" s3_a1xdiag.js | cut -c1-80