kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; cat > d1_ctl.js <<'EOF'
// D-1 の測り方の確かめ（陽性の対照）：毎日の処理の1つ（farmSim）にエラーを起こすと、H.errors に '[farm] sim' が数えられるか
const path = require('path'); const { DotHeadless } = require(path.resolve(process.argv[2]) + '/headless-api.js');
(async () => { const H = new DotHeadless({ seed: 41, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'G' } }); await H.run({ command: 'advanceGames', args: { n: 1 } });
  const e0 = H.errors.length; H.ev("var __f0 = farmSim; farmSim = function () { throw new Error('D1 control'); }"); H._act(); H.G.soloNextDay(); H.G.morningNotes = []; H.ev('farmSim = __f0');
  const got = H.errors.slice(e0); const r = await H.run({ command: 'advanceGames', args: { n: 1 } });
  console.log(JSON.stringify({ captured: got.map(s => String(s).slice(0, 120)), farmTag: got.some(s => /^\[farm\] sim/.test(s)), afterRun: r.ok })); process.exit(0); })().catch(e => { console.log('EXC', e && e.stack); process.exit(1); });
EOF
timeout 600 node d1_ctl.js ../headless142