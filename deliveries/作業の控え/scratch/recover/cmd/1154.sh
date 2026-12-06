kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
cat > /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/s3/patch_rv4.js <<'EOF'
// s3_review_br.js 版4・s3_g9.js 版2：測り方の直し M1（保存が終わるのを待つ）・M2（s3_lib）・M3（開く前にページを読みなおす）。基準は変えない
const fs = require('fs'); const [F, G9] = process.argv.slice(2); let s = fs.readFileSync(F, 'utf8');
const need = (c, w) => { if (!c) { console.error('FAIL ' + w); process.exit(1); } };
const rep = (a, b, n) => { const k = s.split(a).length - 1; need(k === (n || 1), a.slice(0, 60) + ' count ' + k); s = s.split(a).join(b); };
rep("const fs = require('fs'), path = require('path');", `// 版4（2026-12-06 測り方の直し。合否の基準は変えない。報告に書く。s3_browser.js 版4 と同じ）
//   M1：比べる写しと一覧（arc）は、1035 の詳しい記録の一覧の IndexedDB への保存が終わるのを待ってから取る（最大8秒）。待っても終わらない一覧は差に数える。
//   M2：壁の時計から作る名前（ai1035Arc.id・g[].k2 の先頭・tm.run.startSave/at）を比べない（s3_lib の dropMs）。
//   M3：セーブを開く前に毎回ページを読みなおす（新しいページで1回ずつ測るのと同じ）。
const fs = require('fs'), path = require('path');`);
rep("  snap() { const G = window.__game, s = window.__tmEval('bp4TxSnap')(G);", "  async settle(ms) { const t0 = Date.now(), lim = ms || 8000; const busy = () => { const G = window.__game, A = G && G.state && G.state.npb && G.state.npb.ai1035Arc, now = Date.now(); return A && Array.isArray(A.g) ? A.g.filter(e => e && e.st === 'saving' && now - (+e.at || 0) < 10000 + lim).length : 0; };\n    while (busy() && Date.now() - t0 < lim) await new Promise(r => setTimeout(r, 50)); return { left: busy(), waited: Date.now() - t0 }; },\n  async snap() { const w = await window.__g.settle(); const G = window.__game, s = window.__tmEval('bp4TxSnap')(G);");
rep("return { json: s.json, vol: JSON.stringify(s.vol, (k, v) => (k === 'K68_BUF' || k === 'KMB') ? undefined : v), bpm: JSON.stringify(bpm), k68, day: G.state.day }; },", "return { json: s.json, vol: JSON.stringify(s.vol, (k, v) => (k === 'K68_BUF' || k === 'KMB') ? undefined : v), bpm: JSON.stringify(bpm), k68, day: G.state.day, left: w.left, waited: w.waited }; },");
rep("  arc() { const A = window.__game.state.npb.ai1035Arc;", "  async arc() { await window.__g.settle(); const A = window.__game.state.npb.ai1035Arc;");
rep("if (a.k68 !== b.k68) d.push('記事の候補 K68_BUF'); return d; };", "if (a.k68 !== b.k68) d.push('記事の候補 K68_BUF'); if (a.left || b.left) d.push('1035の記録の保存が終わらない'); return d; };");
rep("const E = (B, f, a) => B.p.evaluate(f, a);", "const E = (B, f, a) => B.p.evaluate(f, a);\n// M3：開く前にページを読みなおす\nconst RL = { n: 0, ms: 0 };\nconst OPEN = async (B, j, keep) => { const t0 = Date.now(); await B.p.reload({ waitUntil: 'load', timeout: 180000 }); await B.p.waitForTimeout(1200); await B.p.evaluate(PAGE); RL.n++; RL.ms += Date.now() - t0; R.reload = RL; await B.p.evaluate(x => window.__g.open(x[0], x[1]), [j, !!keep]); };");
rep("E(B, j => window.__g.open(j), ST)", "OPEN(B, ST)", 8);
rep("E(B, j => window.__g.open(j, true), HS)", "OPEN(B, HS, true)", 3);
fs.writeFileSync(F + '.new', s);
// s3_g9.js：PAGE は review_br から読む。開く前に読みなおし、__ARCREL_OFF を立てなおす
let g = fs.readFileSync(G9, 'utf8'); const repg = (a, b, n) => { const k = g.split(a).length - 1; need(k === (n || 1), 'g9 ' + a.slice(0, 50) + ' count ' + k); g = g.split(a).join(b); };
repg("const fs = require('fs'), path = require('path');", "// 版2（2026-12-06 測り方の直し M1・M3。s3_review_br.js 版4 と同じ）：一覧は保存が終わるのを待ってから取る（PAGE の arc）。開く前にページを読みなおす（__ARCREL_OFF は読みなおしのあと立てなおす）\nconst fs = require('fs'), path = require('path');");
repg("const E = (B, f, a) => B.p.evaluate(f, a);", "const E = (B, f, a) => B.p.evaluate(f, a);\nconst OPEN = async (B, j) => { await B.p.reload({ waitUntil: 'load', timeout: 180000 }); await B.p.waitForTimeout(1200); await B.p.evaluate(PAGE); if (B.off) await B.p.evaluate(() => { window.__ARCREL_OFF = 1; }); await B.p.evaluate(x => window.__g.open(x), j); };");
repg("if (off) await E(B, () => { window.__ARCREL_OFF = 1; });", "B.off = off;");
repg("E(B, j => window.__g.open(j), ST)", "OPEN(B, ST)", 2);
fs.writeFileSync(G9 + '.new', g); console.log('OK');
EOF
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness && node $S/work/s3/patch_rv4.js s3_review_br.js s3_g9.js && for f in s3_review_br s3_g9; do cp $f.js.new $S/work/s3/chk_$f.js; node --check $S/work/s3/chk_$f.js && echo "$f SYNTAX_OK"; done; node -e "
const s=require('fs').readFileSync('$S/harness/s3_review_br.js.new','utf8'); const P=s.slice(s.indexOf('const PAGE = \`')+14, s.indexOf('};\`;', s.indexOf('const PAGE = \`'))+2); new Function(P); console.log('PAGE_OK', P.length);"