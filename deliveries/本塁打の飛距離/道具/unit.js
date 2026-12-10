const path = require('path'); const { DotHeadless } = require(path.resolve(process.argv[2], 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(process.argv[2], 'engine.js'), seed: 1 });
const names = ['カブレラ','A.カブレラ','バリー・ボンズ','ボンズ','ミッキー・マントル','サミー・ソーサ','マーク・マグワイア','アレックス・ロドリゲス','A.ロドリゲス','ロドリゲス','B.ロドリゲス','松井 秀喜','松井秀喜','松井 稼頭央','アルバート・プホルス','プホルス','バース','R.バース','ペタジーニ','R.ペタジーニ','T.ブランコ','ブランコ','秋山 幸二','秋山 翔吾','王 貞治','Ａ．カブレラ'];
console.log(JSON.stringify(h.ev(`(function(){ const o = {}; for (const n of ${JSON.stringify(names)}) { const r = window.__hrl.range({ n }); o[n] = r ? r.join('-') : null; } return o; })()`), null, 0)); process.exit(0);
