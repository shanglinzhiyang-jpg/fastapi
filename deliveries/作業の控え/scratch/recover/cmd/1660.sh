kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; { cat <<'EOF'
// 修正版 S3 の補いの試験（計画 7.7、コードの前に書いた基準のとおり）：X-1・X-2・X-3・X-7（ブラウザ）。2026-12-06。
// 道具の部品（boot・PAGE・比べ方）は s3_wkdiag.js（s3_browser.js 版5 と同じもの）を写した。判定の条件は計画 7.7 の表のまま。
// node s3_x.js <html> <physics-v1 の状態.json> <out.json> <s3_browser.json（K の点を読む）> [modes=legacy,shadow,physics-v1] [parts=X1,X2,X3,X7]
//  X-1：残りの日ありのセーブを開いて止めた窓の文を読み、sc.endModal で閉じ、シナリオの窓が出るまで動かして写す。対照：残りの日の無いセーブでシナリオの窓が出たとき（N.lastDay だけ除く）。
//  X-2：1週間の K 回目でエラー → 取り消したあとを「エラーの無い1週間を、取り消した日の前の日までで止めた回」（1日目なら押す前）と比べる。やりなおしは同じ1週間の操作（同じ種）で対照と比べる。
//  X-3：HOOKS の最後が投げる（1日）→ 印が [host] hook、状態の一致、やりなおしの一致。
//  X-7：1日の取り消し（乱数の点・直接の注入 8 関数）のあと、同じ種で3日進めて、対照の3日と同じ。
EOF
sed -n 13,14p s3_wkdiag.js; sed -n 20,21p s3_wkdiag.js
cat <<'EOF'
const [html, physF, outF, b3F, modesA, partsA] = process.argv.slice(2);
const MODES = (modesA || 'legacy,shadow,physics-v1').split(','), PARTS = (partsA || 'X1,X2,X3,X7').split(',');
const R = { html: path.basename(html), checks: [] };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, d, JSON.stringify(v).slice(0, 700)); put(); };
EOF
sed -n 27,91p s3_wkdiag.js
cat <<'EOF'
const DIRECT = ['processDay', 'evDispatch', 'deliverMorning', 'kmDaily', 'cpuFront', 'cpuFrontTeam', 'cpuForeign', 'farmSim'];
(async () => {
  const physJ = fs.readFileSync(physF, 'utf8'), B3 = JSON.parse(fs.readFileSync(b3F, 'utf8'));
  const ST = { 'physics-v1': variant(physJ, N => { delete N.bpExtras; }), shadow: variant(physJ, N => { N.bpMode = 'shadow'; N.bpModeVer = 'bp-1.0-p2'; delete N.bpExtras; }), legacy: variant(physJ, N => { delete N.bpMode; delete N.bpModeVer; delete N.bpExtras; }) };
  const Kof = (M, how) => [...new Set(B3.checks.filter(c => c.id.startsWith(`B-1[${M}] ${how} K=`)).map(c => +c.id.split('K=')[1]))];
  const B = await boot(html); await ARM(B); const p = B.p;
  const last = () => p.evaluate(() => { const i = window.__s3.info(); return { n: i.n, stop: i.stop, last: (i.log || []).slice(-1)[0] || null }; });
  const cal = () => p.evaluate(() => { const G = window.__game, d = window.__tmEval('dateOf')(G, G.state.day); return Date.UTC(d.year, d.month - 1, d.dom) / 864e5; });
  for (const M of MODES) {
    const STJ = ST[M];
    if (PARTS.includes('X2')) {
      for (const K of Kof(M, '1週間')) {
        await OPEN(B, STJ); const c0 = await cal(); const i0 = await last();
        const r = await p.evaluate(k => window.__s3.week('w1', k, 7), K); const s1 = await p.evaluate(() => window.__s3.snap()); const i1 = await last(); const cE = await cal(); const pDays = Math.round(cE - c0);
        const t2r = await p.evaluate(() => window.__s3.week('w2', 0, 7)); const t2 = await p.evaluate(() => window.__s3.snap());
        await OPEN(B, STJ); if (pDays > 0) await p.evaluate(d => window.__s3.week('w1', 0, d), pDays); const ctl = await p.evaluate(() => window.__s3.snap());
        const c2r = await p.evaluate(() => window.__s3.week('w2', 0, 7)); const c2 = await p.evaluate(() => window.__s3.snap());
        const rolled = i1.n === i0.n + 1, d1 = cmp(ctl, s1), d2 = cmp(c2, t2);
        C(`X-2[${M}] 1週間 K=${K}`, '1週間の途中のエラー：取り消したあとが「エラーの無い1週間を、取り消した日の前の日までで止めた回」（1日目なら押す前）と同じ。やりなおしの1週間（同じ種）のあとも対照と同じ',
          rolled && d1.length === 0 && d2.length === 0 && t2r.draws === c2r.draws, { rolled, cause: i1.last && i1.last.cause, pDays, said: r.said, diff: d1, resumeDiff: d2, draws: [c2r.draws, t2r.draws], day: [ctl.day, s1.day, c2.day, t2.day] });
      }
    }
    if (PARTS.includes('X3')) {
      await OPEN(B, STJ); const s0 = await p.evaluate(() => window.__s3.snap()); const i0 = await last();
      await p.evaluate(() => window.__s3.inject('HOOK:last', 1)); const r = await p.evaluate(() => window.__s3.day('d1', 0)); const fired = await p.evaluate(() => window.__s3.injEnd());
      const s1 = await p.evaluate(() => window.__s3.snap()); const i1 = await last(); const t1r = await p.evaluate(() => window.__s3.day('d1', 0)); const t1 = await p.evaluate(() => window.__s3.snap());
      await OPEN(B, STJ); const c1r = await p.evaluate(() => window.__s3.day('d1', 0)); const c1 = await p.evaluate(() => window.__s3.snap());
      const cause = i1.last && i1.last.cause, d = cmp(s0, s1), d2 = cmp(c1, t1);
      C(`X-3[${M}] 1日 HOOK:last`, 'HOOKS の最後が投げる（1日）：記録の印が [host] hook（計画 7.2-8）。状態が前と同じ。やりなおすと対照と同じ',
        !!fired && i1.n === i0.n + 1 && cause === '[host] hook' && d.length === 0 && d2.length === 0 && t1r.draws === c1r.draws, { fired, cause, diff: d, resumeDiff: d2, draws: [c1r.draws, t1r.draws], notes: r.notes });
    }
    if (PARTS.includes('X7')) {
      await OPEN(B, STJ); const cr = []; for (const sd of ['x1', 'x2', 'x3']) cr.push(await p.evaluate(s => window.__s3.day(s, 0), sd)); const c3 = await p.evaluate(() => window.__s3.snap());
      const cases = [...Kof(M, '1日').map(K => ({ k: 'K=' + K, K })), ...DIRECT.map(fn => ({ k: fn, fn }))];
      for (const cs of cases) {
        await OPEN(B, STJ); const i0 = await last();
        if (cs.fn) await p.evaluate(f => window.__s3.inject(f, 1), cs.fn);
        await p.evaluate(k => window.__s3.day('d1', k), cs.K || 0); const fired = cs.fn ? await p.evaluate(() => window.__s3.injEnd()) : 1; const i1 = await last();
        const tr = []; for (const sd of ['x1', 'x2', 'x3']) tr.push(await p.evaluate(s => window.__s3.day(s, 0), sd)); const t3 = await p.evaluate(() => window.__s3.snap());
        const rolled = i1.n === i0.n + 1, d = cmp(c3, t3), dr = tr.map((x, i) => x.draws === cr[i].draws);
        C(`X-7[${M}] 1日 ${cs.k}`, '1日の取り消しのあと、同じ種で3日進めると、対照の3日と同じ（状態の項目・一時記憶・物理の記録・乱数の数）', fired ? (rolled && d.length === 0 && dr.every(Boolean)) : null,
          { fired: !!fired, rolled, cause: i1.last && i1.last.cause, diff: d, drawsSame: dr, day: [c3.day, t3.day] });
      }
    }
    if (PARTS.includes('X1')) {
      const shot = () => p.evaluate(async () => { const G = window.__game, sc = G.ui && G.ui(); const mt = () => sc && sc.modal ? String(sc.modal.title || '') + '\n' + [].concat(sc.modal.text || sc.modal.note || []).join('\n') : '';
        const first = mt(), firstKind = sc && sc.modal ? sc.modal.kind : null; let closed = false;
        if (sc && sc.modal && !/シナリオ/.test(String(sc.modal.title || ''))) { sc.endModal(0); closed = true; }
        const t0 = Date.now(); while (Date.now() - t0 < 5000 && !(sc.modal && /シナリオ/.test(String(sc.modal.title || '')))) await new Promise(r => setTimeout(r, 50));
        return { first: first.slice(0, 600), firstKind, closed, scen: !!(sc.modal && /シナリオ/.test(String(sc.modal.title || ''))), waited: Date.now() - t0, queue: sc && sc.queue ? sc.queue.length : null }; });
      const jn = STJ, jp = variant(STJ, N => { N.bpMode = 'physics-v9'; N.lastDay = Number(N.lastDay) - 1; }), jn9 = variant(STJ, N => { N.bpMode = 'physics-v9'; });
      for (const [vk, J0, J1] of [['physics-v9', jn9, jp]]) {
        await OPEN(B, J0); const a = await shot(); const sn = await p.evaluate(() => window.__s3.snap());
        const i0 = await last(); await B.p.reload({ waitUntil: 'load', timeout: 180000 }); await B.p.waitForTimeout(1200); await B.p.evaluate(PAGE); if (B.armed) await B.p.evaluate(() => window.__s3.arm());
        const op = await p.evaluate(x => window.__s3.openM(x), J1); const bq = await shot(); const sp = await p.evaluate(() => window.__s3.snap()); const ip = await last();
        const o = JSON.parse(sp.json), nL = JSON.parse(sn.json).npb.lastDay, pendKept = Number(o.npb.lastDay) === Number(nL) - 1; o.npb.lastDay = nL; const d = cmp(sn, { ...sp, json: JSON.stringify(o) });
        const msg = bq.first + '\n' + (op.notes || []).join('\n'), msgOK = /物理エンジン/.test(msg) && /選びなおす/.test(msg) && /何も進めていない/.test(msg);
        C(`X-1[${M}・${vk}・プロ野球を開く（残りの日あり）]`, '止めた窓に理由と選びなおし方。乱数 0 回。窓を閉じてシナリオの窓が出たあとの写しが、残りの日の無いセーブでシナリオの窓が出たときと同じ（N.lastDay だけ除く）',
          pendKept && msgOK && op.draws === 0 && a.scen && bq.scen && d.length === 0, { pendKept, msgOK, draws: op.draws, ctlScen: a.scen, scen: bq.scen, closed: bq.closed, firstKind: bq.firstKind, diff: d, msg: bq.first.slice(0, 300), waited: [a.waited, bq.waited] });
      }
    }
  }
  await B.b.close(); const f = R.checks.filter(c => c.st === 'FAIL').length, n = R.checks.filter(c => c.st === 'PASS').length; console.log(`SUMMARY pass ${n} fail ${f}`); put(); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); put(); process.exit(1); });
EOF
} > s3_x.js; node --check s3_x.js && echo SYNTAX_OK; grep -c . s3_x.js