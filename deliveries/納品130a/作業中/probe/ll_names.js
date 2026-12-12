// v7 の読みこみと同じそろえ（_cmpLoadLike）が、エンジンの名前を全部見つけられるか（調べるためだけ）
const path = require('path'); const [HD, SAVE] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); const r = h._cmpLoadLike(); process.stdout.write(JSON.stringify({ r, errors: h.errors.slice(-3) }) + '\n'); process.exit(0);
