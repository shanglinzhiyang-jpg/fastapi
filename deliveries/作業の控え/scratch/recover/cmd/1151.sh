kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
cat > /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/s3/patch_br4.js <<'EOF'
// s3_browser.js 版4：測り方の直し M1（保存が終わるのを待ってから写す）・M1b（同期の写しの保存の途中）・M3（開く前にページを読みなおす）。基準は変えない
const fs = require('fs'); const F = process.argv[2]; let s = fs.readFileSync(F, 'utf8');
const need = (c, w) => { if (!c) { console.error('FAIL ' + w); process.exit(1); } };
const rep = (a, b, n) => { const k = s.split(a).length - 1; need(k === (n || 1), a.slice(0, 60) + ' count ' + k); s = s.split(a).join(b); };
// 0) 見出し
rep("const fs = require('fs'), path = require('path');", `// 版4（2026-12-06 測り方の直し。合否の基準は変えない。報告に書く）
//   M1：比べる写しは、1035 の詳しい記録の一覧（ai1035Arc.g[]）の IndexedDB への保存が終わるのを待ってから取る（最大8秒。保存を始めて間もない 'saving' だけを待つ）。
//       待っても終わらない一覧は「1035の記録の保存が終わらない」として差に数える（G-9 の直しを確かめる所）。
//   M1b：1週間の各日の頭に同期で取る写し（待てない）は、保存の途中だった一覧の st を、保存が終わったときの 'ok' として比べる（s3_lib の inflight）。
//   M2：壁の時計から作る名前（ai1035Arc.id・g[].k2 の先頭・tm.run.startSave/at）を比べない（s3_lib の dropMs）。
//   M3：セーブを開く前に毎回ページを読みなおす（新しいページで1回ずつ測るのと同じ。前の回のページの記憶が残らない）。同じページで開きなおした回は B-0s に参考として記録する。
const fs = require('fs'), path = require('path');`);
rep("const { items, sameItems, h, normMark, diffKeys, deepPaths, dropMsKeys } = require('./s3_lib.js');", "const { items, sameItems, h, normMark, diffKeys, deepPaths, dropMsKeys, dropArcAt, dropWall } = require('./s3_lib.js');");
// 1) PAGE の写し
rep("  snap() { const G = window.__game, c0 = window.__rcnt, s = window.__tmEval('bp4TxSnap')(G); const bpm = s.bpm ? JSON.parse(JSON.stringify(s.bpm, (k, v) => k === 'ms' ? undefined : v)) : null;\n    return { json: s.json, vol: JSON.stringify(s.vol), bpm: JSON.stringify(bpm), rng: window.__rget(), rcnt: window.__rcnt, snapDraws: window.__rcnt - c0, day: G.state.day }; },",
"  snapS() { const G = window.__game, c0 = window.__rcnt, s = window.__tmEval('bp4TxSnap')(G); const bpm = s.bpm ? JSON.parse(JSON.stringify(s.bpm, (k, v) => k === 'ms' ? undefined : v)) : null;\n    const A = G.state.npb && G.state.npb.ai1035Arc, now = Date.now(); const fl = A && Array.isArray(A.g) ? A.g.map((e, i) => (e && e.st === 'saving' && now - (+e.at || 0) < 10000) ? i : -1).filter(i => i >= 0) : [];\n    return { json: s.json, vol: JSON.stringify(s.vol), bpm: JSON.stringify(bpm), rng: window.__rget(), rcnt: window.__rcnt, snapDraws: window.__rcnt - c0, day: G.state.day, fl, sync: true }; },\n  async settle(ms) { const t0 = Date.now(), lim = ms || 8000; const busy = () => { const G = window.__game, A = G && G.state && G.state.npb && G.state.npb.ai1035Arc, now = Date.now(); return A && Array.isArray(A.g) ? A.g.filter(e => e && e.st === 'saving' && now - (+e.at || 0) < 10000 + lim).length : 0; };\n    while (busy() && Date.now() - t0 < lim) await new Promise(r => setTimeout(r, 50)); return { left: busy(), waited: Date.now() - t0 }; },\n  async snap() { const rng = window.__rget(), rc = window.__rcnt; const w = await window.__s3.settle(); const s = window.__s3.snapS(); s.rng = rng; s.rcnt0 = rc; s.sync = false; s.left = w.left; s.waited = w.waited; return s; },");
// 2) 1週間の各日の頭（同期）
rep("window.__s3.pre = () => { const s = window.__s3.snap(); window.__s3.days.push", "window.__s3.pre = () => { const s = window.__s3.snapS(); window.__s3.days.push");
rep("window.__s3.pre = () => { window.__s3.days.push({ s: window.__s3.snap(), c: window.__rcnt }", "window.__s3.pre = () => { window.__s3.days.push({ s: window.__s3.snapS(), c: window.__rcnt }", 2);
// 3) 比べ方
rep("const IT = j => items(JSON.parse(j), { dropMs: true });", "const IT = s => items(JSON.parse(s.json), { dropMs: true, inflight: s.sync ? s.fl : null });\nconst NJ = j => { const st = JSON.parse(j); if (st.npb) { if (st.npb.__hm) st.npb.__hm = dropMsKeys(st.npb.__hm); st.npb = dropWall(dropArcAt(st.npb)); } return st; };\nconst LEFT = s => (s && !s.sync && s.left) ? s.left : 0;");
rep("const cmp = (a, b) => { const A = { it: IT(a.json), vol: h(a.vol), bpm: hb(a.bpm) }, B = { it: IT(b.json), vol: h(b.vol), bpm: hb(b.bpm) }; const d = sameItems(A.it, B.it); if (A.vol !== B.vol) d.push('エンジンの一時記憶'); if (A.bpm !== B.bpm) d.push('物理の記録（状態の外）'); return d; };",
"const cmp = (a, b) => { const A = { it: IT(a), vol: h(a.vol), bpm: hb(a.bpm) }, B = { it: IT(b), vol: h(b.vol), bpm: hb(b.bpm) }; const d = sameItems(A.it, B.it); if (A.vol !== B.vol) d.push('エンジンの一時記憶'); if (A.bpm !== B.bpm) d.push('物理の記録（状態の外）'); if (LEFT(a) || LEFT(b)) d.push('1035の記録の保存が終わらない'); return d; };");
rep("const lite = s => ({ it: IT(s.json), vol: h(s.vol), bpm: hb(s.bpm), rng: s.rng, day: s.day });", "const lite = s => ({ it: IT(s), vol: h(s.vol), bpm: hb(s.bpm), rng: s.rng, day: s.day, left: LEFT(s) });\n// M3：開く前にページを読みなおす\nconst ARM = async B => { B.armed = true; await B.p.evaluate(() => window.__s3.arm()); };\nconst RL = { n: 0, ms: 0 };\nconst OPEN = async (B, j) => { const t0 = Date.now(); await B.p.reload({ waitUntil: 'load', timeout: 180000 }); await B.p.waitForTimeout(1200); await B.p.evaluate(PAGE); if (B.armed) await B.p.evaluate(() => window.__s3.arm()); RL.n++; RL.ms += Date.now() - t0; R.reload = RL; await B.p.evaluate(x => window.__s3.open(x), j); };");
// 4) 開く・仕掛ける
for (const X of ['ST.legacy', 'ST.unknown', 'ST[k]']) rep(`p.evaluate(j => window.__s3.open(j), ${X})`, `OPEN(B, ${X})`);
rep("pa.evaluate(j => window.__s3.open(j), ST[M])", "OPEN(A, ST[M])", 2);
rep("p.evaluate(j => window.__s3.open(j), ST[M])", "OPEN(B, ST[M])", 6);
rep("await p.evaluate(() => window.__s3.arm());", "await ARM(B);", 2);
rep("await pa.evaluate(() => window.__s3.arm());", "await ARM(A);");
// 5) B-0 の文と参考の B-0s
rep("C(`B-0[${M}]`, '試験の前提：同じページでセーブを開きなおして同じ乱数で1日進めると、2回とも同じ（開きなおしで前の回の記憶が残らない）'", "C(`B-0[${M}]`, '試験の前提：ページを読みなおしてセーブを開き（M3）、同じ乱数で1日進めると、2回とも同じ'");
rep("deep: cmp(c1.s1, c2.s1).length ? deepPaths(dropMsKeys(JSON.parse(c1.s1.json)), dropMsKeys(JSON.parse(c2.s1.json)), 30) : []", "deep: cmp(c1.s1, c2.s1).length ? deepPaths(NJ(c1.s1.json), NJ(c2.s1.json), 30) : [], left: [c1.s1.left, c2.s1.left], waited: [c1.s1.waited, c2.s1.waited]");
const i0 = s.indexOf("    // エラーの点（1日）：範囲ごとに最初・真ん中・最後");
need(i0 > 0, 'B-0s anchor');
s = s.slice(0, i0) + "    // B-0s（参考・判定しない）：ページを読みなおさずに、同じページで開きなおした回。前の回のページの記憶が残る所を記録する（直す前からある動き。報告に書く）\n    { await OPEN(B, ST[M]); await p.evaluate(() => window.__s3.day('b1', 0)); const x1 = await p.evaluate(() => window.__s3.snap()); await p.evaluate(j => window.__s3.open(j), ST[M]); await p.evaluate(() => window.__s3.day('b1', 0)); const x2 = await p.evaluate(() => window.__s3.snap());\n      C(`B-0s[${M}]`, '参考（判定しない）：ページを読みなおさずに同じページで同じセーブを開きなおし、同じ乱数で1日進めた2回のちがい（前の回のページの記憶が残る所）', null, { diff: cmp(x1, x2), deep: deepPaths(NJ(x1.json), NJ(x2.json), 20), bpmDeep: deepPaths(normMark(JSON.parse(x1.bpm)), normMark(JSON.parse(x2.bpm)), 6), volSame: h(x1.vol) === h(x2.vol), rngSame: x1.rng === x2.rng }); }\n" + s.slice(i0);
// 6) B-4 の比べに保存が終わらない一覧
rep("if (s.rng !== x.s1.rng) d.push('乱数'); if (!d.length) same++;", "if (s.rng !== x.s1.rng) d.push('乱数'); if (s.left || x.s1.left) d.push('保存が終わらない'); if (!d.length) same++;", 2);
need(!/window\.__s3\.open\(j\), ST/.test(s.replace("await p.evaluate(j => window.__s3.open(j), ST[M]); await p.evaluate(() => window.__s3.day('b1', 0)); const x2", '')), 'leftover open');
fs.writeFileSync(F + '.new', s); console.log('OK');
EOF
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness && node $S/work/s3/patch_br4.js s3_browser.js && node --check s3_browser.js.new && grep -c "OPEN(" s3_browser.js.new && grep -n "__s3.open(j)" s3_browser.js.new | cut -c1-150