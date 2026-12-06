// 1日（または何日か）のあいだに、ゲームの乱数（RND・Math.random）を引いた関数を数える（区切り7：乱数の分離の調査）
// node x_rndinv.js <headlessDir> <save.json> [days]
const path = require('path');
const [hdir, save, days = '3'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const H = new DotHeadless({ seed: 7, quiet: true }); H.loadSave(save);
const C = {}, R = {}; const f = H.w.__rng;
f.tr = () => { const fr = String(new Error().stack).split('\n').slice(2, 16).map(s => s.trim().replace(/^at /, '').replace(/ \(.*$/, '').replace(/^.*[\/\\]engine\.js.*$/, '(anon)')); const i = fr.findIndex(x => x === 'RND' || x === 'baseRandom'); const caller = fr[(i >= 0 ? i : -1) + 1] || fr[0]; C[caller] = (C[caller] || 0) + 1; const root = fr.slice(1).reverse().find(x => /^(sim|half|leadAtBat|playGame|farm|crit|cr[A-Z]|ka[A-Z]|k12|k29|k68|k69|sns|rq|SAI|pn|paper|news|tv|ev|deliver|km|tm|inj|trade|tr[A-Z]|mlb|evo|p2|p3|ob|ftb|fc|ilv|intl|award|aw)/.test(x)); R[root || '?'] = (R[root || '?'] || 0) + 1; };
H._act(); for (let i = 0; i < +days; i++) H._day(); f.tr = null;
const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]);
console.log(JSON.stringify({ total: Object.values(C).reduce((a, b) => a + b, 0), callers: top(C).slice(0, 70), roots: top(R).slice(0, 50) }));
process.exit(0);
