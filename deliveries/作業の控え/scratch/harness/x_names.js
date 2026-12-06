const path = require('path'); const { DotHeadless } = require(path.resolve(process.argv[2]) + '/headless-api.js');
const H = new DotHeadless({ seed: 1, quiet: true });
for (const n of ['leadAtBat', 'halfInning', 'simGameBody', 'changePitcher', 'leadGame', 'leadChooseCatcher', 'reviewPlay', 'pickPitch', 'leadPitch', 'mkGameCtx', 'kmPlayOne', 'kmPending', 'simGame', 'playGame', 'tmRested', 'recOf', 'ensureAb', 'abv'])
  { let t; try { t = typeof H.ev(n); } catch (e) { t = 'ERR ' + String(e.message).slice(0, 40); } console.log(n, t); }
process.exit(0);
