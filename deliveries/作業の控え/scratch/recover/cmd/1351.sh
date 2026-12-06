kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; mkdir -p bak_v3; cp mode_restore.js bak_v3/mode_restore.js.v1; cp s3_shots.js bak_v3/s3_shots.js.v1; node - <<'EOF'
const fs = require('fs');
// ホストの start は、プロ野球の画面が閉じるまで終わらない約束を返す（openNPB の new Promise(res => new NpbScene(g, res, q))）。待たずに呼び、画面が積まれるまで待つ。
const W = `const pr = window.__solo.start(ST, false); pr.catch(e => console.error('[test] start', e)); { const G0 = window.__game, t0 = performance.now(); while (!(G0.stack && G0.stack.length) && performance.now() - t0 < 30000) await new Promise(r => setTimeout(r, 50)); if (!(G0.stack && G0.stack.length)) throw new Error('[test] start：30秒で画面が積まれない'); }`;
let a = fs.readFileSync('mode_restore.js', 'utf8'); const n0 = a.length;
const o1 = "await window.__solo.start(JSON.parse(j), false);", o2 = "await window.__solo.start(st, false);";
if (a.split(o1).length !== 2 || a.split(o2).length !== 2) throw new Error('mode_restore: anchor');
a = a.replace(o1, W.replace('ST', 'JSON.parse(j)')).replace(o2, W.replace('ST', 'st'));
a = a.replace("const { items, sameItems, h, normMark } = require('./s3_lib.js');", "const { items, sameItems, h, normMark } = require('./s3_lib.js');\n// 版2（2026-12-06 17:30 道具の直し）：版1は PAGE.start で await window.__solo.start(...) をしていた。ホストの start は openNPB の約束（プロ野球の画面が閉じるまで終わらない）を待つので、\n//   評価が終わらず、その間にブラウザのメモリが増えて落ちた（15:34・17:17 の Target crashed、Chrome 8.6 GB）。→ 待たずに呼び、画面が積まれるまで（最大30秒）待つ。基準は変えない。");
fs.writeFileSync('mode_restore.js.new', a);
let b = fs.readFileSync('s3_shots.js', 'utf8'); const o3 = "await p.evaluate(async j => { await window.__solo.start(JSON.parse(j), false); }, cs.st);";
if (b.split(o3).length !== 2) throw new Error('s3_shots: anchor');
b = b.replace(o3, "await p.evaluate(async j => { " + W.replace('ST', 'JSON.parse(j)') + " }, cs.st);");
b = b.replace("const fs = require('fs'), path = require('path');", "// 版2（2026-12-06 17:30 道具の直し）：版1は await window.__solo.start(...) で、プロ野球の画面が閉じるまで終わらない約束を待っていた（16:13 の EXIT 124 も、待ちの時間ではなくこれが原因と考えられる）。\n//   → 待たずに呼び、画面が積まれるまで（最大30秒）待つ。基準は変えない。\nconst fs = require('fs'), path = require('path');");
fs.writeFileSync('s3_shots.js.new', b); console.log('ok', n0, a.length, b.length);
EOF
node --check mode_restore.js.new && node --check s3_shots.js.new && mv mode_restore.js.new mode_restore.js && mv s3_shots.js.new s3_shots.js && grep -c '30秒で画面が積まれない' mode_restore.js s3_shots.js