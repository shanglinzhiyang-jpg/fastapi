kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; mkdir -p $S/work/s3/g; cat > $S/work/s3/t/g_probe.js <<'EOF'
const path = require('path'); const D = require(path.resolve(process.argv[2]) + '/headless-api.js').DotHeadless;
(async () => { const H = new D({ seed: 41, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'G' } }); await H.run({ command: 'advanceGames', args: { n: 2 } });
  H._act(); const G = H.G, N = H._N(); console.log('me', !!N.me, N.me && N.me.st, 'evOff', N.opt && N.opt.ev, 'hold', N.mgr.hold);
  const kp = () => +H.ev('kmPending')(G, H._N()), my = () => !!H.ev('S_hasMyGame')(H._N());
  let found = null; for (let i = 0; i < 120 && !found; i++) { const p = kp(), m = my(); if (i < 6) console.log(i, 'day', G.state.day, 'done', N.S.done, 'pend', p, 'my', m); if (p >= 2 && !m) { found = { i, day: G.state.day, done: H._N().S.done, p }; break; } if (p >= 2) H.ev('kmPlayOne')({ queue: [], say() { } }, G, H._N()); else H._day(); G.morningNotes = []; }
  console.log('found', JSON.stringify(found)); let c = 0; H.ev('(() => { const o = k68Cand; k68Cand = function () { window.__k68n = (window.__k68n || 0) + 1; return o.apply(this, arguments); }; })()');
  await H.run({ command: 'advanceGames', args: { n: 6 } }); console.log('k68Cand calls in 6 games', H.w.__k68n, 'K68_BUF', H.ev('K68_BUF.length'));
})().catch(e => { console.error(e); process.exit(1); });
EOF
cd $S/harness && timeout 600 node $S/work/s3/t/g_probe.js ../headless144 2>&1 | grep -v "^\[" | tail -15