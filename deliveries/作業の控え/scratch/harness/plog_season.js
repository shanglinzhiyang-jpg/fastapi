// 修正51：1シーズン（公式戦を最後まで）での一球記録の大きさ・総数・時間（同じ種の headless126 と時間をくらべる）
// node plog_season.js <headless(new)> <headless(old)> <out.json>
const path = require('path'), fs = require('fs');
const [hn, ho, outF] = process.argv.slice(2);
const { DotHeadless: DN } = require(path.resolve(hn) + '/headless-api.js'), { DotHeadless: DO } = require(path.resolve(ho) + '/headless-api.js');
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); console.log(s, id, d, JSON.stringify(v).slice(0, 1500)); };
(async () => {
  const run = async (C, seed) => { const H = new C({ seed, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'G' } }); const t0 = process.hrtime.bigint(); await H.run({ command: 'finishSeason' }); const sec = Number(process.hrtime.bigint() - t0) / 1e9; H._act(); return { H, sec: +sec.toFixed(1) }; };
  const a = await run(DN, 31);
  // 時間はエンジンの外（Node の時計）で測る。ヘッドレスのエンジンの中の Date.now は決まった値を返すので使えない
  const tm = () => process.hrtime.bigint(), ms = (x, y) => +(Number(y - x) / 1e6).toFixed(1);
  const m = a.H.ev(`(()=>{const N=CUR_N,y=num(N.S.y),PC=N.hrp.pc[String(y)];let t=0;for(const v of Object.values(PC.p))t+=num(v.n);const Y=N.plog.y[String(y)];let b=0;for(const G of Y.g)b+=G.s.length;
    return {done:N.S.done,games:Y.g.length,hrp:t,bytes:b,json:JSON.stringify(N.plog).length,saveJson:JSON.stringify(N).length,ids:Y.id.length,tp:Y.tp.length,rk:Y.rk,full:Y.full||0,redo:Y.redo||0};})()`);
  const t0 = tm(); m.np = a.H.ev(`(()=>{PLOG_CACHE.clear();globalThis.__plogC=plogPrep(plogCols(CUR_N,num(CUR_N.S.y)));return __plogC.np;})()`);
  const t1 = tm(); a.H.ev(`(()=>plogCount(__plogC,plogPred(CUR_N,__plogC,{}),'actual').n)()`);
  const t2 = tm(); m.nFilt = a.H.ev(`(()=>plogCount(__plogC,plogPred(CUR_N,__plogC,{team:'G',side:'L',count:'s2'}),'actual').n)()`);
  const t3 = tm(); a.H.ev(`(()=>{delete globalThis.__plogC;return 1;})()`);
  Object.assign(m, { msDecode: ms(t0, t1), msCountAll: ms(t1, t2), msCountFilt: ms(t2, t3) });
  const b = await run(DO, 31);
  const same = JSON.stringify([a.H._N().S.st, a.H._rngState()]) === JSON.stringify([b.H._N().S.st, b.H._rngState()]);
  T('PLOG-S1', '1シーズン（2004年巨人・種31・公式戦を最後まで）：一球記録の総数＝公式戦の投球数・記録の大きさ・読む時間', m.np === m.hrp && !m.full, m);
  T('PLOG-S2', '参考（INFO）：シーズンを進める時間（記録あり＝headless127・記録なし＝headless126・同じ種）。順位と乱数の状態が同じ', same ? 'INFO' : false, { secNew: a.sec, secOld: b.sec, ratio: +(a.sec / b.sec).toFixed(3), sameStandingsAndRng: same });
  fs.writeFileSync(outF, JSON.stringify({ R }, null, 1)); process.exit(0);
})().catch(e => { console.log('ERR', e.stack); process.exit(1); });
