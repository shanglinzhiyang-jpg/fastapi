const path = require('path'); const { DotHeadless } = require(path.resolve(process.argv[2]) + '/headless-api.js');
(async () => { const H = new DotHeadless({ seed: 31, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'G' } });
  const N = H._N(); console.log('keys', Object.keys(N).slice(0, 40).join(','), 'S', typeof N.S, N.S && N.S.y);
  H.w.__N1N = N; try { console.log(H.ev('JSON.stringify(oopKsRun(window.__N1N, "G", 1))')); } catch (e) { console.log('ERR', e && e.stack ? e.stack.split('\n').slice(0, 6).join(' | ') : String(e)); }
  process.exit(0); })();
