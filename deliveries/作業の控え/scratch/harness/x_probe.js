const path = require('path'); const { DotHeadless } = require(path.resolve(process.argv[2]) + '/headless-api.js');
(async () => {
  const H = new DotHeadless({ seed: 11, quiet: true }); await H.run({ command: 'loadSave', args: { path: process.argv[3] } });
  const names = ['simGame', 'simGameGen', 'simGameBody', 'playGame', 'ensureAb', 'prepTeam', 'playRoundR', 'mkGameCtx', 'leadGame', 'buildMatchup', 'kmSimFast', 'quickSim', 'simFast', 'fastGame'];
  const C = {}; H.w.__cnt = C;
  for (const n of names) { let f; try { f = H.ev(n); } catch (e) { continue; } if (typeof f !== 'function') continue; C[n] = 0; H.w['__o_' + n] = f; const gen = f.constructor && f.constructor.name === 'GeneratorFunction';
    H.w['__w_' + n] = gen ? function* (...a) { C[n]++; return yield* f.apply(this, a); } : function (...a) { C[n]++; return f.apply(this, a); }; try { H.ev(`${n} = window.__w_${n}`); } catch (e) { C[n] = 'ASSIGN-ERR ' + e.message; } }
  H._day(); console.log(JSON.stringify(C)); process.exit(0);
})();
