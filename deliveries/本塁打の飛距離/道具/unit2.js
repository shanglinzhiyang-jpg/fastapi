// 新しい決まりの確かめ：OBは選手のID、再現チームは kkey の名前。自分で作った選手（ob も kkey もない）には当てはめない。
const path = require('path'); const { DotHeadless } = require(path.resolve(process.argv[2], 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(process.argv[2], 'engine.js'), seed: 1 });
const r = h.ev(`(function(){ const R = window.__hrl.range, J = x => x ? x.join('-') : null, o = { user: {}, real: {}, ob: {}, obOther: 0, obOtherEx: [] };
  for (const n of ['カブレラ','バリー・ボンズ','ボンズ','ミッキー・マントル','サミー・ソーサ','マーク・マグワイア','アレックス・ロドリゲス','アルバート・プホルス','松井 秀喜','バース','ペタジーニ','ブランコ','秋山 幸二','王 貞治'])
    { o.user[n] = J(R({ n })); o.user[n + '(real無しkkey)'] = J(R({ n, kkey: 'X|1|' + n })); }
  for (const k of ['G2002|55|松井 秀喜','L2002|42|カブレラ','T1985|44|バース','S1999|42|ペタジーニ','D2010|42|ブランコ','L1987|1|秋山 幸二','G1977|1|王 貞治','S2002|5|ロドリゲス','L2004|1|松井 稼頭央','H2015|9|秋山 翔吾']) o.real[k] = J(R({ real: 1, kkey: k }));
  for (const v of OB_DATA) { const x = J(R({ ob: v.id })); if (x) (o.ob[v.n] = o.ob[v.n] || {})[x] = (((o.ob[v.n] || {})[x]) || 0) + 1; }
  /* OB_DATA に無い同名の作った選手も null */
  o.fakeOb = J(R({ ob: 'myteam_bonds2001' })); return o; })()`);
console.log(JSON.stringify(r, null, 1)); require('fs').writeFileSync(process.argv[3], JSON.stringify(r, null, 1)); process.exit(0);
