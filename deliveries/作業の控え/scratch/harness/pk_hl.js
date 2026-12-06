// 修正32「球場のくわしい設定」の試験（ヘッドレス）
// node pk_hl.js <headlessDir(new)> <headlessDir(old)> <out.json> <seasonsDir> <wikiDir>
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hdN, hdO, outF, seasonsDir, wikiDir] = process.argv.slice(2);
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 1800)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const { newCustom, SC } = require('./pk_lib.js');
const stateHash = H => { const N = H._N(), S = N.S; return hash(JSON.stringify([S.st, S.bs, S.ps, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj]), H._rngState()])); };
const close = (a, b, e) => Math.abs(a - b) <= (e || 1e-9);
// 日本語版ウィキペディアの値（work/park/wiki_*.tsv）を読む。フェンスの「5.0-5.3」「2.5/3.6/3.4」「3.2-4.37」は書かれた値の平均
function wiki() {
  const rows = [];
  for (const f of ['wiki_A.tsv', 'wiki_B.tsv', 'wiki_C.tsv']) for (const ln of fs.readFileSync(path.join(wikiDir, f), 'utf8').split('\n')) { if (!ln || ln[0] === '#' || ln.startsWith('park\t')) continue; const c = ln.split('\t'); rows.push({ park: c[0], years: c[1], lf: c[2], lc: c[3], cf: c[4], rc: c[5], rf: c[6], fh: c[7], turf: c[8], roof: c[9], foul: c[10] }); }
  const fh = s => { const v = String(s).split(/[-/]/).map(Number).filter(Number.isFinite); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 100) / 100 : NaN; };
  return rows.map(r => Object.assign(r, { lf: +r.lf, lc: +r.lc, cf: +r.cf, rc: +r.rc, rf: +r.rf, fhV: fh(r.fh) }));
}
// 実在の球場の行と、ウィキペディアの表の行の対応
const WMAP = { tokyo: ['東京ドーム', '1988-'], koshien: ['阪神甲子園球場', '2009-'], nagoyaD: ['ナゴヤドーム', '1997-2025'], nagoyaD26: ['ナゴヤドーム', '2026-'], yokohama: ['横浜スタジアム', '1978-'], hiroshima: ['広島市民球場（初代）', '1957-2008'],
  mazda: ['MAZDA Zoom-Zoom スタジアム広島', '2009-'], jingu: ['明治神宮野球場', '2008-'], fukuoka14: ['福岡ドーム', '-2014'], fukuoka15: ['福岡ドーム', '2015-'], sapporo: ['札幌ドーム', '2001-'], osakaD: ['大阪ドーム', '1997-'],
  marine: ['千葉マリンスタジアム', '-'], seibuD: ['西武ドーム', '1999-'], miyagi26: ['宮城球場', '2026-'], kobe: ['ほっともっとフィールド神戸', '2003-'], osakaS: ['大阪スタヂアム', '1972-1998'], fujiidera: ['藤井寺球場', '1985-2005'] };
(async () => {
  const { DotHeadless } = require(path.resolve(hdN) + '/headless-api.js');
  const { DotHeadless: DO } = require(path.resolve(hdO) + '/headless-api.js');
  // ---- PK-01：設定がないとき（古いセーブ・ふつうの球団・広さだけ・くわしい設定をやめた）は、前の版（headless90）と試合の結果・選手・乱数がまったく同じ
  {
    const out = [];
    for (const [lbl, mk] of [
      ['ふつうの球団（中日・2004年）40日', async H => { await H.run({ command: 'newSeason', args: { team: 'D' } }); }],
      ['オリジナル球団（広島の枠）40日', async H => { newCustom(H, 'C'); }],
      ['オリジナル球団・球場の広さ「広い」40日', async H => { const N = newCustom(H, 'C'); H.ev('tedSet')(N, 'C', 'size', 'wide'); }],
      ['オリジナル球団・くわしい設定をやめた（{off:1}）40日', async H => { const N = newCustom(H, 'C'); const C = H.ev('npbCfg')(N); C.ted = C.ted || {}; C.ted.C = Object.assign(C.ted.C || {}, { pk: { off: 1 }, pkY: 2004, pkOld: null }); }]]) {
      const res = [];
      for (const DH of [DotHeadless, DO]) { const H = new DH({ seed: 41, quiet: true }); await mk(H); await H.run({ command: 'advanceGames', args: { n: 40 } }); res.push(stateHash(H)); }
      out.push({ lbl, new: res[0], old: res[1], same: res[0] === res[1] });
    }
    T('PK-01', '設定がないとき（ふつうの球団・オリジナル球団・広さだけ・くわしい設定をやめた）は、前の版と試合の結果・選手・乱数がまったく同じ（40日ずつ）', out.every(x => x.same), out);
  }
  const H = new DotHeadless({ seed: 7, quiet: true }), ev = H.ev; let N = newCustom(H, 'C');
  // ---- PK-02：実在の球場18（寸法はウィキペディアの表と同じ。本塁打・安打の出やすさはゲームの球場の値と同じ）
  {
    const W = wiki(), real = ev('PK_REAL'), out = [];
    for (const P of real) {
      const m = WMAP[P.k], w = m && W.find(r => r.park === m[0] && r.years === m[1]); const pk = ev('pkFromReal')(P), hr = ev('pkHrAbs')(pk), hit = ev('pkHit')(pk);
      const g = P.pf ? ev('pkPfOf')(P.pf[0], P.pf[1]) : null, gb = P.base ? ev('pkPfOf')(...real.find(x => x.k === P.base).pf) : null;
      const dimOK = !!w && ['lf', 'lc', 'cf', 'rc', 'rf'].every(k => close(P[k], w[k])) && close(P.fh, w.fhV, 0.006) && (P.turf === 'nat') === /^nat/.test(w.turf) && (w.roof === 'NA' || w.roof.replace('?', '') === P.roof);
      const valOK = g ? close(hr, g.hr, 1e-9) && close(hit, g.hit, 1e-12) : P.base ? Math.abs(Math.log(hr / gb.hr) - Math.log(ev('pkHrRaw')(pk) / ev('pkHrRaw')(ev('pkFromReal')(real.find(x => x.k === P.base))))) < 1e-9 : Math.abs(pk.adj) < 1e-12;
      out.push({ k: P.k, n: P.n, wiki: w ? `${w.lf}/${w.lc}/${w.cf}/${w.rc}/${w.rf} フェンス${w.fh}（${w.fhV}）${w.turf} ${w.roof}` : 'なし', game: g ? g.hr : P.base ? `くせは${P.base}から` : 'くせなし', hr: +hr.toFixed(4), dimOK, valOK });
    }
    T('PK-02', '実在の球場18：距離・フェンス・芝・屋根はウィキペディアの表（work/park/wiki_*.tsv）と同じ（屋根の記述がない球場は屋外）。本塁打・安打の出やすさはゲームの球場の値とぴったり同じ（バンテリンドーム2026は〜2025のくせから式の差だけ、宮城2026はくせなし）', out.length === 18 && out.every(x => x.dimOK && x.valOK), out);
  }
  // ---- PK-03：式（標準＝×1.00、左右対称なら打者の左右で同じ、深い・高いほど本塁打が減る、天然芝）
  {
    const STD = ev('pkNorm')(ev('PK_STD')), hr = o => ev('pkHrAbs')(ev('pkNorm')(Object.assign({}, STD, o))) / ev('PARK_MEAN');
    const sym = ev('pkNorm')(Object.assign({}, STD, { lf: 95, rf: 95, lc: 118, rc: 118 })), asym = ev('pkNorm')(Object.assign({}, STD, { lf: 92, rf: 106, lc: 108, rc: 118 }));
    const X = pk => ({ pk, asym: pk.lf !== pk.rf || pk.lc !== pk.rc }), b = (bt, pull) => ({ bt, pull }), pR = { th: 'R' }, pL = { th: 'L' };
    const hand = { symR: ev('pkHand')(X(sym), b('R', 70), pR), symL: ev('pkHand')(X(sym), b('L', 30), pR), asymR: ev('pkHand')(X(asym), b('R', 50), pR), asymL: ev('pkHand')(X(asym), b('L', 50), pR), asymS_vsL: ev('pkHand')(X(asym), b('S', 50), pL), asymS_vsR: ev('pkHand')(X(asym), b('S', 50), pR) };
    const nat = ev('pkNorm')(Object.assign({}, STD, { turf: 'nat' }));
    const o = { std: hr({}), deep: hr({ lc: 120, rc: 120 }), shallow: hr({ lc: 106, rc: 106 }), fence6: hr({ fh: 6 }), fence2: hr({ fh: 2 }), hand, d2fence6: ev('pkD2')(ev('pkNorm')(Object.assign({}, STD, { fh: 6 }))), natD2: ev('pkD2')(nat), natD3: ev('pkD3')(nat), natHit: ev('pkHit')(nat), err: ev('PK_ERR'), inj: ev('PK_INJ') };
    const ok = close(o.std, 1, 1e-12) && o.deep < 1 && o.shallow > 1 && o.fence6 < 1 && o.fence2 > 1 && o.d2fence6 > 0 && hand.symR === 1 && hand.symL === 1 && hand.asymR > 1 && hand.asymL < 1 && close(hand.asymS_vsL, hand.asymR) && close(hand.asymS_vsR, hand.asymL) && close(o.natD2, -0.012) && close(o.natD3, -0.003) && close(o.natHit, -0.004) && o.err.nat === 1.15 && o.inj.nat === 0.88;
    T('PK-03', '式：標準の球場は本塁打×1.00。左右中間が深い・フェンスが高いと本塁打が減り、高いフェンスは二塁打が増える。左右対称なら打者の左右で同じ、非対称なら引っぱる側が近い打者が増える（両打ちは投手の逆）。天然芝は二塁打−1.2・三塁打−0.3ポイント・安打−.004・失策×1.15・故障×0.88', ok, o);
  }
  // ---- PK-04：画面（球団のエディット →「球場の広さ」→「くわしく決める」）。項目を変えると保存され、効き目の画面・実在の球場・やめる・広さにもどす
  {
    const log = []; const sc = SC([8, 3, 0, /*左翼*/ 0, 4, /*左中間*/ 1, 0, /*中堅*/ 2, 12, /*右中間*/ 3, 16, /*右翼*/ 4, 22, /*フェンス*/ 5, 13, /*屋根*/ 6, 0, /*芝*/ 7, 1, /*ファウル*/ 8, 0, /*効き目*/ 10, /*もどる*/ 12, /*球団のエディットのもどる*/ 9], log);
    await ev('tedMenu')(sc, N); const st = ev('npbCfg')(N).ted.C, pk = ev('pkLatest')(N, 'C');
    const titles = log.filter(x => x.t).map(x => x.t), fx = (log.find(x => x.info === 'この球場の効き目') || {}).L || [];
    const a = { pk, titles: titles.slice(0, 6), sizeItems: (log.find(x => x.t === '球場の広さ') || {}).items, menuItems: (log.filter(x => x.t && x.t.startsWith('球場のくわしい設定'))[1] || {}).items, fx, says: log.filter(x => x.say).map(x => x.say) };
    const ok1 = pk && pk.lf === 92 && pk.lc === 100 && pk.cf === 134 && pk.rc === 130 && pk.rf === 110 && pk.fh === 10 && pk.roof === 'dome' && pk.turf === 'nat' && pk.foul === 'wide' && a.sizeItems.length === 4 && /くわしく決める/.test(a.sizeItems[3]) && fx.some(s => /^本塁打：×/.test(s)) && fx.some(s => /右打者×.*左打者×/.test(s)) && fx.some(s => /雨天中止：なし/.test(s)) && a.says.length === 9;
    // 実在の球場（東京ドーム）→ 寸法・くせ。メニューの右に「くわしい設定」
    const log2 = []; await ev('tedMenu')(SC([8, 3, 9, 0, 12, 9], log2), N); const pk2 = ev('pkLatest')(N, 'C'); const main2 = log2.filter(x => x.t === '球団のエディット').pop();
    const ok2 = pk2.src === 'tokyo' && pk2.lc === 110 && pk2.fh === 4.24 && pk2.roof === 'dome' && close(ev('pkHrAbs')(pk2), 1.2, 1e-9) && /くわしい設定/.test(main2.items[8]);
    // やめる → 広さの設定にもどる。くわしい設定のあいだに「広い」を選ぶと、くわしい設定をやめて広いに
    const log3 = []; await ev('tedMenu')(SC([8, 3, 11, 9], log3), N); const off = ev('pkLatest')(N, 'C'), main3 = log3.filter(x => x.t === '球団のエディット').pop();
    await ev('tedMenu')(SC([8, 3, 0, 12, 9], []), N); const on4 = !!ev('pkLatest')(N, 'C');
    const log5 = []; await ev('tedMenu')(SC([8, 1, 9], log5), N); const off5 = ev('pkLatest')(N, 'C'), sz = ev('npbCfg')(N).ted.C.size, inf5 = (log5.find(x => x.info === '球場の広さ') || {}).L;
    const ok3 = off === null && !/くわしい/.test(main3.items[8]) && on4 && off5 === null && sz === 'wide' && inf5.some(s => /くわしい設定はやめた/.test(s));
    // これまでの台本（off_tedit の [7,0,8,2,9]）も同じように動く
    const log6 = []; await ev('tedMenu')(SC([7, 0, 8, 2, 9], log6), N); const ok4 = ev('npbCfg')(N).ted.C.size === 'narrow' && ev('npbCfg')(N).ted.C.cap === 20000;
    T('PK-04', '画面：「球場の広さ」に「くわしく決める」。左翼・左中間・中堅・右中間・右翼・フェンス・屋根・芝・ファウルゾーンを変えると保存（9回の「〜にした」）。効き目の画面、実在の球場（東京ドーム）、やめる、くわしい設定中に「広い」を選ぶとやめて広いに。これまでの台本も同じ', ok1 && ok2 && ok3 && ok4, { a, tokyo: pk2, main2: main2.items[8], off, main3: main3.items[8], on4, off5, sz, inf5, ok: [ok1, ok2, ok3, ok4] });
  }
  // ---- PK-05：いつから（開幕前なら今季から、シーズン中は翌年から。2回変えても今季は前の設定。やめるのも翌年から）
  {
    ev('pkSet')(N, 'C', Object.assign(ev('pkNew')('C'), { lf: 95, rf: 95 })); const y0 = ev('gmYear')(N), e0 = ev('pkProbe')(N, 'C');
    await H.run({ command: 'advanceGames', args: { n: 3 } }); const S = N.S, y = S.y;
    const yA = ev('pkSet')(N, 'C', Object.assign({}, ev('pkLatest')(N, 'C'), { lf: 105, rf: 105, roof: 'dome' })); const yB = ev('pkSet')(N, 'C', Object.assign({}, ev('pkLatest')(N, 'C'), { cf: 130 }));
    const now = ev('pkEffOf')(N, 'C', S), next = ev('pkEffOf')(N, 'C', { y: y + 1 }), hrNow = ev('parkHR')(N, S, 'C').h, hrNext = ev('parkHR')(N, { y: y + 1 }, 'C').h;
    ev('pkDomeSync')(N, S); const domeNow = ev('DOME').includes('C'); ev('pkDomeSync')(N, { y: y + 1 }); const domeNext = ev('DOME').includes('C'); ev('pkDomeSync')(N, S);
    const lg = []; await ev('pkMenu')(SC([12], lg), N, 'C'); const title = lg[0].t;
    const yC = ev('pkSet')(N, 'C', null); const offNow = ev('pkEffOf')(N, 'C', S), offNext = ev('pkEffOf')(N, 'C', { y: y + 1 });
    const o = { y0, pre: { eff: e0.eff && e0.eff.lf, pendY: e0.pendY }, y, done: S.done, yA, yB, now: now && [now.lf, now.cf, now.roof], next: next && [next.lf, next.cf, next.roof], hrNow, hrNext, domeNow, domeNext, title, yC, offNow: offNow && offNow.lf, offNext };
    const ok = o.pre.eff === 95 && o.pre.pendY === 0 && S.done > 0 && yA === y + 1 && yB === y + 1 && now.lf === 95 && now.cf === 122 && now.roof === 'open' && next.lf === 105 && next.cf === 130 && next.roof === 'dome' && hrNext < hrNow && !domeNow && domeNext && title.includes(`（${y + 1}年から）`) && yC === y + 1 && offNow && offNow.lf === 95 && offNext === null;
    T('PK-05', 'いつから：開幕前に変えると今季から。シーズン中に2回変えても今季は前の設定のまま、翌年から新しい設定（本塁打・ドーム）。メニューに「（翌年から）」。やめるのもシーズン中なら翌年から', ok, o);
  }
  // ---- PK-06：ドームの一覧（雨天中止・デーゲーム・空調の画面）
  {
    const H2 = new DotHeadless({ seed: 8, quiet: true }), e2 = H2.ev, N2 = newCustom(H2, 'C'); e2('pkSet')(N2, 'C', Object.assign(e2('pkNew')('C'), { roof: 'dome' }));
    await H2.run({ command: 'advanceGames', args: { n: 2 } }); const d1 = e2('DOME').slice();
    const lg = []; await e2('npbAcMenu')(SC([-1], lg), N2); const acList = lg[0].items;
    const H3 = new DotHeadless({ seed: 9, quiet: true }), e3 = H3.ev, N3 = newCustom(H3, 'G'); e3('pkSet')(N3, 'G', Object.assign(e3('pkNew')('G'), { roof: 'open' }));
    await H3.run({ command: 'advanceGames', args: { n: 2 } }); const d2 = e3('DOME').slice(), acG = e3('parkHR')(N3, N3.S, 'G'); e3('npbCfg')(N3).ac.G = 'out'; const acG2 = e3('parkHR')(N3, N3.S, 'G');
    const H4 = new DotHeadless({ seed: 10, quiet: true }); await H4.run({ command: 'newSeason', args: { team: 'D' } }); await H4.run({ command: 'advanceGames', args: { n: 1 } }); const d3 = H4.ev('DOME').slice();
    const ok = d1.includes('C') && acList.some(s => s.includes(e2('TEAM').C.park)) && !d2.includes('G') && close(acG.h, acG2.h) && d3.join() === 'G,D,H,F,Bu,L';
    T('PK-06', 'ドーム：広島の枠（屋外）をドームにすると、ドームの一覧（雨天中止なし・デーゲームが少ない）に入り、空調の画面にも出る。巨人の枠（ドーム）を屋外にすると一覧から外れ、空調は効かない。設定のないゲームはもとの6球場', ok, { d1, acList, d2, acG: acG.h, acG_out: acG2.h, d3 });
  }
  // ---- PK-07：地方球場（死のロードなど）で行う試合には効かない
  const actH = () => { H._act(); ev('(n => { CUR_N = n; return 1; })')(N); };
  {
    actH();
    const S = N.S; ev('pkSet')(N, 'C', Object.assign(ev('pkNew')('C'), { lf: 90, rf: 90 })); const yy = S.y; ev('npbCfg')(N).ted.C.pkY = yy; ev('npbCfg')(N).ted.C.pkOld = null;
    const base = ev('mkGameCtx')(N, S, 'C', 'G', 'R', 50, S.done);
    ev(`(() => { globalThis.__pv = p5Venue; p5Venue = function (S, h, r, md) { return h === 'C' ? { reg: 1, dome: 0, name: 'テスト市民球場', hr: 1.12 } : globalThis.__pv.apply(this, arguments); }; return 1; })()`);
    const reg = ev('mkGameCtx')(N, S, 'C', 'G', 'R', 50, S.done); ev('p5Venue = globalThis.__pv');
    const o = { home: { pk: !!base.pk, pfHR: base.pfHR.h, pfHit: base.pfHit }, regional: { pk: !!reg.pk, pfHR: reg.pfHR.h, pfHit: reg.pfHit } };
    T('PK-07', '本拠地の試合だけに効き、地方球場で行う試合（p5Venue）には効かない（本塁打は地方球場の値、安打の補正なし）', o.home.pk && !o.regional.pk && close(o.regional.pfHR, 1.12) && o.regional.pfHit === 0, o);
  }
  // ---- PK-08：本塁打の飛距離の表示（フェンスまでの距離）・ラッキーゾーン・次の試合の球場の説明・選手の特性の球場
  {
    actH();
    const pk = ev('pkNorm')(Object.assign({}, ev('PK_STD'), { lf: 91, lc: 109, cf: 126, rc: 117, rf: 99 })), ctx = { pk: { pk } }; const us = [0, 0.3, 0.7, 0.999].map(t => (() => t));
    const L = us.map(u => ev('pkFence')(ctx, '左', u)), Rr = us.map(u => ev('pkFence')(ctx, '右', u)), C = us.map(u => ev('pkFence')(ctx, '中', u)), none = ev('pkFence')({}, '左', us[1]);
    const S = N.S, tp = ev('tr5Park')('C'), eff = ev('pkEffOf')(N, 'C', S), lbl = ev('pkLblF')('C');
    const H5 = new DotHeadless({ seed: 12, quiet: true }), e5 = H5.ev, N5 = newCustom(H5, 'T'); e5('npbCfg')(N5).lucky = 'on'; const nm0 = e5('parkName')(N5, { y: 2004 }, 'T'); e5('pkSet')(N5, 'T', e5('pkNew')('T')); const nm1 = e5('parkName')(N5, { y: 2004 }, 'T');
    const o = { left: L, right: Rr, center: C, none, trait: tp, effHr: ev('pkHrAbs')(eff), lbl, nm0, nm1 };
    const ok = L.every(v => v >= 91 && v <= 109) && Rr.every(v => v >= 99 && v <= 117) && C.every(v => v <= 126 && v >= 113) && none === 0 && tp.dome === (eff.roof === 'dome') && close(tp.hr, o.effHr) && close(lbl, o.effHr / ev('PARK_MEAN')) && /ラッキーゾーン/.test(nm0) && !/ラッキーゾーン/.test(nm1);
    T('PK-08', '本塁打の飛距離の表示：左は左翼〜左中間、右は右翼〜右中間、中は中堅の近くのフェンス（設定がなければ前のまま）。ラッキーゾーンは置かない。選手の特性・次の試合の説明の球場もくわしい設定の値', ok, o);
  }
  // ---- PK-09：セーブと読み込み（新しい版で残る・効き目も同じ。前の版で読んでも止まらない）
  {
    const H6 = new DotHeadless({ seed: 13, quiet: true }), e6 = H6.ev, N6 = newCustom(H6, 'C'); e6('pkSet')(N6, 'C', e6('pkFromReal')(e6('PK_REAL').find(x => x.k === 'koshien')));
    await H6.run({ command: 'advanceGames', args: { n: 3 } }); e6('pkSet')(N6, 'C', Object.assign({}, e6('pkLatest')(N6, 'C'), { lf: 100, rf: 100 }));
    const json = JSON.stringify(H6.G.state), before = { now: e6('parkHR')(N6, N6.S, 'C').h, next: e6('parkHR')(N6, { y: N6.S.y + 1 }, 'C').h, ted: e6('npbCfg')(N6).ted.C };
    const H7 = new DotHeadless({ seed: 14, quiet: true }); H7.G.state = JSON.parse(json); H7.G.stack = []; H7.G.morningNotes = []; H7.API.openNPB(H7.G); const N7 = H7._N();
    const after = { now: H7.ev('parkHR')(N7, N7.S, 'C').h, next: H7.ev('parkHR')(N7, { y: N7.S.y + 1 }, 'C').h }; await H7.run({ command: 'advanceGames', args: { n: 2 } });
    const H8 = new DO({ seed: 15, quiet: true }); H8.G.state = JSON.parse(json); H8.G.stack = []; H8.G.morningNotes = []; H8.API.openNPB(H8.G); let oldErr = null; try { await H8.run({ command: 'advanceGames', args: { n: 3 } }); } catch (e) { oldErr = String(e); }
    const o = { before, after, newErrors: (H7.errors || []).length, oldErrors: (H8.errors || []).length, oldErr, oldDone: H8._N().S.done };
    T('PK-09', 'セーブと読み込み：くわしい設定（今季の設定と翌年からの変更）が残り、本塁打の出やすさも同じ。前の版（headless90）で読んでも、試合が進む（くわしい設定は使われない）', close(before.now, after.now) && close(before.next, after.next) && before.now !== before.next && o.newErrors === 0 && o.oldErrors === 0 && !oldErr && o.oldDone > 0, o);
  }
  // ---- PK-10：故障の倍率（天然芝）
  {
    actH();
    const S = N.S; ev('pkSet')(N, 'C', Object.assign(ev('pkNew')('C'), { turf: 'nat' })); ev('npbCfg')(N).ted.C.pkY = S.y; ev('npbCfg')(N).ted.C.pkOld = null;
    const o = { game: ev('pkInjMul')(N, S, 'C', 1), day: ev('pkInjMul')(N, S, 'C', 0.5), other: ev('pkInjMul')(N, S, 'G', 1) };
    ev('pkSet')(N, 'C', Object.assign(ev('pkNew')('C'), { turf: 'art' })); ev('npbCfg')(N).ted.C.pkY = S.y; o.art = ev('pkInjMul')(N, S, 'C', 1);
    T('PK-10', '故障：天然芝の本拠地は、その球場の試合で×0.88、自分の選手のふだん（毎日）の故障で×0.94。人工芝・ほかの球団は×1', close(o.game, 0.88) && close(o.day, 0.94) && o.other === 1 && o.art === 1, o);
  }
  // ---- PK-20〜：シーズンの結果（pk_season.js の出力）
  if (seasonsDir && fs.existsSync(seasonsDir)) {
    const L = {}; for (const f of fs.readdirSync(seasonsDir)) if (f.endsWith('.json')) { const d = JSON.parse(fs.readFileSync(path.join(seasonsDir, f), 'utf8')); (L[d.cfg] = L[d.cfg] || []).push(d); }
    const sum = c => { const A = L[c] || []; const t = { PA: 0, AB: 0, H: 0, D: 0, T: 0, HR: 0, K: 0, SF: 0, E: 0, rain: 0, injG: 0, injD: 0, n: A.length, hand: { R: [0, 0], L: [0, 0], S: [0, 0] }, err: 0 };
      for (const d of A) { for (const k of ['PA', 'AB', 'H', 'D', 'T', 'HR', 'K', 'SF']) t[k] += d.T[k]; t.E += d.E; t.rain += d.rain; t.injG += d.injG; t.injD += d.injD; for (const h of ['R', 'L', 'S']) { t.hand[h][0] += d.hand[h][0]; t.hand[h][1] += d.hand[h][1]; } t.err += (d.errors || []).length; }
      t.hrPA = t.HR / t.PA; t.d2 = t.D / (t.H - t.HR); t.d3 = t.T / (t.H - t.HR); t.babip = (t.H - t.HR) / (t.AB - t.K - t.HR + t.SF); return t; };
    const S0 = sum('STD'), pkC = o => ev('pkNorm')(Object.assign({}, ev('PK_STD'), o)), pr = o => ev('pkHrAbs')(pkC(o)) / ev('PARK_MEAN');
    const CF = { BIG: { lf: 102, lc: 122, cf: 126, rc: 122, rf: 102, fh: 5 }, SMALL: { lf: 92, lc: 106, cf: 116, rc: 106, rf: 92, fh: 2.5 }, ASYM: { lf: 92, lc: 108, cf: 122, rc: 118, rf: 106 } };
    const allErr = Object.keys(L).reduce((s, c) => s + sum(c).err, 0);
    // 2つのモード：史実モード（もとの設定。実在の選手の成績を史実に寄せる補正・史実のペースがある）と、もしもモード（cfg の末尾が _RAW。補正なし）
    // 史実のペースは選手ごとの本塁打・安打をその選手の実際のペースへ戻すので、12球団すべての球場を変えると、その差の一部を打ち消す。エンジンそのものの効き目はもしもモードで測る
    const has = c => (L[c] || []).length >= 2, R_ = c => has(c + '_RAW') ? c + '_RAW' : c, S0r = sum(R_('STD')), b0 = c => /_RAW$/.test(c) ? S0r : S0;
    // PK-20 本塁打（もしもモード）
    { const o = {}; let ok = has('STD_RAW') && allErr === 0; for (const c of ['BIG', 'SMALL']) { const s = sum(c + '_RAW'), m = s.hrPA / S0r.hrPA, p = pr(CF[c]), share = Math.log(m) / Math.log(p); o[c] = { n: s.n, measured: +m.toFixed(3), predicted: +p.toFixed(3), shareOfLog: +share.toFixed(2) }; ok = ok && s.n >= 2 && share >= 0.5 && share <= 1.3; }
      o.NONE_RAW = { hrPA: +sum('NONE_RAW').hrPA.toFixed(5), STD_RAW: +S0r.hrPA.toFixed(5) }; T('PK-20', '本塁打（もしもモード＝史実に寄せる補正なし。12球団すべてに同じ設定・2シーズンずつ）：広い球場・狭い球場の本塁打の割合の変化が、式の予想の5割〜13割（対数で）', ok, o); }
    // PK-20b 本塁打（史実モード）
    { const o = {}; const sb = sum('BIG'), ss = sum('SMALL'); for (const [c, s] of [['BIG', sb], ['SMALL', ss]]) { const m = s.hrPA / S0.hrPA, p = pr(CF[c]); o[c] = { n: s.n, measured: +m.toFixed(3), predicted: +p.toFixed(3), shareOfLog: +(Math.log(m) / Math.log(p)).toFixed(2) }; }
      o.NONE = { hrPA: +sum('NONE').hrPA.toFixed(5), STD: +S0.hrPA.toFixed(5) };
      T('PK-20b', '本塁打（史実モード＝もとの設定）：史実のペースに寄せる補正が、球場の差の一部を打ち消す。向きは保つ（広い球場で減り、狭い球場で増える）。縮み方（予想の何割か）を記録', S0.n >= 2 && sb.n >= 2 && ss.n >= 2 && sb.hrPA < S0.hrPA && ss.hrPA > S0.hrPA, o); }
    // PK-21 二塁打・三塁打（もしもモードがあればそちら）
    { const o = {}; let ok = true; for (const [c0, k] of [['BIG', 'd2'], ['SMALL', 'd2'], ['NAT', 'd2'], ['BIG', 'd3'], ['NAT', 'd3']]) { const c = R_(c0), s = sum(c), B0 = b0(c), pk = pkC(CF[c0] || (c0 === 'NAT' ? { turf: 'nat' } : {})), p = k === 'd2' ? ev('pkD2')(pk) : ev('pkD3')(pk), m = s[k] - B0[k], tol = k === 'd2' ? 0.006 : 0.003, h = sum(c0)[k] - S0[k]; o[`${c}.${k}`] = { measured: +m.toFixed(4), predicted: +p.toFixed(4), tol, histMode: +h.toFixed(4) }; ok = ok && s.n >= 2 && Math.abs(m - p) <= Math.max(tol, Math.abs(p) * 0.4); }
      T('PK-21', '二塁打・三塁打（安打のうちの割合の差。標準の球場との差。もしもモード）：広い球場で増え、狭い球場・天然芝で減る。予想との差は二塁打±0.6・三塁打±0.3ポイント（または予想の4割）まで。史実モードの差も記録', ok, o); }
    // PK-22 安打になる割合（もしもモード）
    { const o = {}; let ok = true; for (const [c0, k] of [['FOULW', { foul: 'wide' }], ['NAT', { turf: 'nat' }], ['BIG', CF.BIG]]) { const c = R_(c0), s = sum(c), p = ev('pkHit')(pkC(k)), m = s.babip - b0(c).babip, h = sum(c0).babip - S0.babip; o[c] = { n: s.n, base_n: b0(c).n, measured: +m.toFixed(4), predicted: +p.toFixed(4), histMode: +h.toFixed(4), perSeason: (L[c] || []).map(d => +d.babip.toFixed(4)) }; ok = ok && s.n >= 2 && Math.abs(m - p) <= 0.004; }
      T('PK-22', '安打になる割合（BABIP。もしもモード）：ファウルゾーン広い・天然芝で下がり、広い外野で上がる（予想との差±.004まで。もしもモードはシーズンごとのぶれが大きい＝同じ設定の2シーズンで最大.009ちがった＝ので、標準・広い・ファウル広い・天然芝は6シーズンずつ）。史実モードでは安打のペースの補正でほぼ消える（記録）', ok, o); }
    // PK-23 失策（両モードを合わせた4シーズン）
    { const a = sum('NAT'), ar = sum('NAT_RAW'), m = (a.E + ar.E) / (S0.E + (has('NAT_RAW') ? S0r.E : 0)); T('PK-23', '失策：天然芝で×1.15の予想（0.07以内。史実モード・もしもモードの4シーズン）', Math.abs(m - 1.15) <= 0.07, { NAT: a.E, STD: S0.E, NAT_RAW: ar.E, STD_RAW: S0r.E, ratio: +m.toFixed(3) }); }
    // PK-24 雨天中止
    { const A = L.ALLDOME || [], op = sum('ALLOPEN'), rh = A.map(d => d.rainHome), rv = A.map(d => d.rainVenue), tot = A.map(d => d.rain); T('PK-24', '雨天中止：すべてドームなら本拠地の球場では0（地方球場＝屋外での主催試合は雨で流れることがある。回数は記録）。すべて屋外は標準（もとの6球場がドーム）より多い', A.length >= 2 && rh.every(v => v === 0) && op.rain > S0.rain && S0.rain > 0, { ALLDOME: { home: rh, venue: rv, total: tot }, STD: S0.rain, ALLOPEN: op.rain }); }
    // PK-25 故障
    { const x = sum('INJX4'), nt = sum('NAT'), g = x.injG / S0.injG, dd = x.injD / S0.injD; T('PK-25', '故障の配線：天然芝の倍率を試験だけ4にすると、試合で出た選手の故障が約4倍・毎日の故障が約2.5倍（1＋0.5×3）になる＝ふたつの故障の計算に効いている。実際の倍率（0.88・0.94）での回数は記録', g >= 3 && g <= 5.2 && dd >= 1.9 && dd <= 3.2, { INJX4: { g: x.injG, d: x.injD }, STD: { g: S0.injG, d: S0.injD }, ratioG: +g.toFixed(2), ratioD: +dd.toFixed(2), NAT: { g: nt.injG, d: nt.injD, ratioG: +(nt.injG / S0.injG).toFixed(2), ratioD: +(nt.injD / S0.injD).toFixed(2) } }); }
    // PK-26 左右非対称（もしもモードがあればそちら）
    { const hr = (A, B) => ({ R: (A.hand.R[1] / A.hand.R[0]) / (B.hand.R[1] / B.hand.R[0]), L: (A.hand.L[1] / A.hand.L[0]) / (B.hand.L[1] / B.hand.L[0]) }); const c = R_('ASYM'), x = hr(sum(c), b0(c)), y = hr(sum('ASYM'), S0), pk = pkC(CF.ASYM), base = pr(CF.ASYM), pR = base * ev('pkHandF')(pk, 'R', 0), pL = base * ev('pkHandF')(pk, 'L', 0);
      T('PK-26', '左右非対称（左翼92・右翼106。もしもモード）：右打者の本塁打は増え、左打者は増え方が小さい（右打者の倍率＞左打者の倍率）。史実モードも記録', x.R > x.L && x.R > 1, { mode: c, R: +x.R.toFixed(3), L: +x.L.toFixed(3), predR: +pR.toFixed(3), predL: +pL.toFixed(3), histMode: { R: +y.R.toFixed(3), L: +y.L.toFixed(3) } }); }
    // PK-27 オリジナル球団の本拠地だけ（両モード）
    { const gB = ev('pkPfOf')('広島市民', 2004).hr; const pg = A => A.reduce((s, d) => s + d.home.hrHome, 0) / A.reduce((s, d) => s + d.home.gHome, 0), po = A => A.reduce((s, d) => s + d.home.hrOther, 0) / A.reduce((s, d) => s + (840 - d.home.gHome), 0), sh = (m, p) => Math.log(m) / Math.log(p);
      const one = sfx => { const hn = L['HOME_NONE' + sfx] || [], hb = L['HOME_BIG' + sfx] || [], hs = L['HOME_SMALL' + sfx] || []; if (!(hn.length && hb.length && hs.length)) return null;
        const o = { none: { home: +pg(hn).toFixed(3), other: +po(hn).toFixed(3) }, big: { home: +pg(hb).toFixed(3), other: +po(hb).toFixed(3), measured: +(pg(hb) / pg(hn)).toFixed(3), predicted: +(pr(CF.BIG) * 0.97 / gB).toFixed(3) }, small: { home: +pg(hs).toFixed(3), other: +po(hs).toFixed(3), measured: +(pg(hs) / pg(hn)).toFixed(3), predicted: +(pr(CF.SMALL) * 0.97 / gB).toFixed(3) }, minSideD: hs.map(d => d.home.minSideD) };
        o.big.share = +sh(o.big.measured, o.big.predicted).toFixed(2); o.small.share = +sh(o.small.measured, o.small.predicted).toFixed(2); o.otherOk = Math.abs(o.big.other / o.none.other - 1) <= 0.08 && Math.abs(o.small.other / o.none.other - 1) <= 0.08; return o; };
      const raw = one('_RAW'), hist = one(''), ok = !!(raw && hist) && raw.big.share >= 0.4 && raw.small.share >= 0.4 && raw.otherOk && hist.otherOk && hist.big.measured < 1 && hist.small.measured > 1;
      T('PK-27', 'オリジナル球団（広島の枠）の本拠地だけ：もしもモードで、広い球場で本拠地の試合の本塁打が減り、狭い球場で増える（予想の対数の4割以上）。史実モードでも向きは同じ。どちらもほかの試合の本塁打はほぼ同じ（±8％）', ok, { raw, hist }); }
  }
  console.log('DONE', R.filter(x => x.ok).length + '/' + R.length);
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
