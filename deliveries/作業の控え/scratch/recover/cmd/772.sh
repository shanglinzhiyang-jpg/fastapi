kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/harness/s3_holdbase.js <<'EOF'
// 修正版 S3 版2 の G-4 の入力：監督モードの新しいシーズンを始めたところ（開幕を待つ日）のブラウザのセーブを作る
// node s3_holdbase.js <headless dir> <out.browser.json> [seed=41]
const path = require('path'); const [hd, out, sA] = process.argv.slice(2); const D = require(path.resolve(hd) + '/headless-api.js').DotHeadless;
(async () => { const H = new D({ seed: +(sA || 41), quiet: true }); const r = await H.run({ command: 'newSeason', args: { team: 'G' } }); if (!r.ok) throw new Error('newSeason ' + JSON.stringify(r).slice(0, 300));
  H._act(); const G = H.G, N = H._N(); console.log(JSON.stringify({ day: G.state.day, lastDay: N.lastDay, hold: N.mgr && N.mgr.hold, done: N.S && N.S.done, y: N.S && N.S.y, pend: +H.ev('kmPending')(G, N), me: !!N.me, built: !!(N.mgr && N.mgr.custom && N.mgr.custom.built) }));
  H.exportBrowserSave(out); console.log('wrote', out); })().catch(e => { console.error(e); process.exit(1); });
EOF
node --check $S/harness/s3_holdbase.js && echo OK