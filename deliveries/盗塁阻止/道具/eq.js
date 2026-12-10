// 補正なしの一致：node eq.js <HD> <seed> <year> <team> <off|on|none> [物理]
// シーズン（140試合）のあと、N.S（記録）を JSON にしてハッシュを出す。off は __csr があれば補正を「なし」にする。
const path = require('path'), crypto = require('crypto');
const [HD, seed, year, team, mode, phys] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +seed });
h.newSeason({ team, year: +year, leagueYear: +year }); if (phys) h.setPhysicsMode({ mode: phys });
const has = h.ev('!!window.__csr');
if (has && mode !== 'none') h.ev(`window.__csr.set(window.__game.state.npb, ${mode === 'on'})`);
if (process.env.HOFF) h.ev("(()=>{ const C = npbCfg(window.__game.state.npb); C.hinpa = C.tora = C.owarai = 'off'; return 1; })()");
h.finishSeason();
const js = h.ev('JSON.stringify(window.__game.state.npb.S)');
const st = h.ev(`(function(){ const N = window.__game.state.npb, S = N.S; let sb = 0, cs = 0; for (const a of Object.values(S.bs)) { sb += num(a[B.SB]); cs += num(a[B.CS]); } return { sb, cs, cnt: window.__csr ? window.__csr.cnt : null }; })()`);
console.log(JSON.stringify({ HD, seed, mode, has, len: js.length, sha: crypto.createHash('sha256').update(js).digest('hex').slice(0, 16), st, err: h.errors.length }));
process.exit(0);
