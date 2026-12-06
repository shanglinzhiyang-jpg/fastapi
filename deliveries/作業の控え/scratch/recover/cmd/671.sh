kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; cat > ../work/s3/t/hooks_diag.js <<'EOF'
const path = require('path'); const { DotHeadless } = require(path.resolve(process.argv[2]) + '/headless-api.js');
(async () => { const H = new DotHeadless({ seed: 41, quiet: true }); await H.run({ command: 'loadSave', args: { path: process.argv[3] } }); H._act();
  H.HOOKS.forEach((f, i) => console.log(i, String(f).replace(/\s+/g, ' ').slice(0, 160))); process.exit(0); })().catch(e => { console.error(e); process.exit(1); });
EOF
timeout 300 node ../work/s3/t/hooks_diag.js ../headless143 ../work/s3/r101_fhl_legacy/base.json 2>&1 | tail -12