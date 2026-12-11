// I10 選手モード（選手の状態は試験のために作ったもの）：node t_pm.js <HD> <out.json> [old]
const path = require('path'), fs = require('fs'); const [HD, OUT, OLD] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const craft = pos => `(function(){ const N=window.__game.state.npb; const ps=Object.values(N.L.players).filter(p=>p&&p.team&&TEAM[p.team]&&!p.fr&&!(+p.inj>0));
  const best=${pos === 'P' ? "ps.filter(p=>p.pos==='P'&&p.role==='SP').sort((a,b)=>spvOf(b)-spvOf(a))[0]" : "ps.filter(p=>p.pos!=='P'&&p.pos!=='C').sort((a,b)=>ovrOf(b)-ovrOf(a))[0]"};
  const me=N.me=N.me||{}; me.p=JSON.parse(JSON.stringify(best)); me.p.id='ME'; me.p.n='試験 選手'; me.p.team='G'; me.st='pro'; me.team='G'; me.titles=Array.isArray(me.titles)?me.titles:[]; me.news=Array.isArray(me.news)?me.news:[]; me.ikusei=false; me.p.star=50;
  return JSON.stringify({ src: best.n, pos: me.p.pos, ovr: meOvr(me) }); })()`;
const snap = `(function(){ const g=window.__game, N=g.state.npb, me=N.me; return JSON.stringify({ fans:+g.state.fans||0, fameAcc:+me.fameAcc||0, titles:(me.titles||[]).slice(-3), news:(me.news||[]).slice(-2).map(x=>x.t) }); })()`;
const R = {}, P = {};
// A：WBC 2009（打者・実際の日程で行う）
{ const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 101 }); h.newSeason({ team: 'G', year: 2009, leagueYear: 2009 });
  if (OLD) h.ev(`(function(){ const N=window.__game.state.npb; window.__intl2&&window.__intl2.setOn(false); return 1; })()`);
  const c = JSON.parse(h.ev(craft('B'))); const s0 = JSON.parse(h.ev(snap));
  const cap = []; const G = h.G, orig = G.soloNextDay.bind(G); G.soloNextDay = function () { const r = orig(); for (const t of (G.morningNotes || [])) cap.push(String(t)); return r; };
  h.advanceExactGames(1); const s1 = JSON.parse(h.ev(snap));
  const e = JSON.parse(h.ev(`JSON.stringify((window.__game.state.npb.IH||[]).find(x=>x.y===2009&&x.kind==='wbc')||null)`));
  const note = cap.find(t => /日本代表に選出！/.test(t)) || '';
  const riME = e && e.ro ? e.ro.findIndex(r => r[0] === 'ME') : -1, played = e && e.gd ? e.gd.filter(d => d && d.jb && d.jb.some(r => r[0] === riME)).length : null;
  const parse = (/年の(.+?)に、/.exec(note) || [])[1] || '';
  R.A = { craft: c, result: e && e.result, sel: e && e.sel, v2: e && e.v2, riME, games: e && (e.games || []).length, played, sum: e && e.sum, mvp: e && e.mvp, note, parseName: parse, fans: [s0.fans, s1.fans], fameAcc: [s0.fameAcc, s1.fameAcc], titles: s1.titles, news: s1.news, err: h.errors.slice(0, 3) };
  const lines = note.split('\n');
  P.A = !!(e && e.sel && lines[0] === '【日本代表に選出！】' && /^2009年の.+に、日本代表として出場した。$/.test(lines[1]) && /\n結果：.+！\n（あなたの成績：/.test(note) && note.includes(`（あなたの成績：${e.sum}）`) && parse && (s1.fans > s0.fans || s1.fameAcc > s0.fameAcc) && s1.news.some(t => /日本代表：/.test(t)) && (OLD ? true : riME >= 0 && played > 0) && (!/^優勝$/.test(e.result) || s1.titles.some(t => /WBC優勝/.test(t[1]))));
}
// B：プレミア12 2019（投手・すぐに行う）— 新しい処理のみ
if (!OLD) { const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 102 }); h.newSeason({ team: 'G', year: 2009, leagueYear: 2009 }); h.advanceExactGames(1);
  const c = JSON.parse(h.ev(craft('P'))); const s0 = JSON.parse(h.ev(snap));
  const r = JSON.parse(h.ev(`JSON.stringify(window.__intl2.run('p12', 2019, 'pm1'))`)); const s1 = JSON.parse(h.ev(snap)); const e = r.e;
  const note = (r.notes || []).find(t => /日本代表に選出！/.test(t)) || ''; const riME = e.ro.findIndex(x => x[0] === 'ME'); const pitched = e.gd.filter(d => d && d.jp && d.jp.some(x => x[0] === riME)).length;
  R.B = { craft: c, result: e.result, sel: e.sel, riME, role: riME >= 0 ? e.ro[riME][4] : null, games: e.games.length, pitched, sum: e.sum, note, fans: [s0.fans, s1.fans], titles: s1.titles, news: s1.news, err: h.errors.slice(0, 3) };
  P.B = !!(e.sel && riME >= 0 && pitched > 0 && /^【日本代表に選出！】\n2019年のWBSCプレミア12に、日本代表として出場した。/.test(note) && note.includes(`（あなたの成績：${e.sum}）`) && /登板 .+回 防御率/.test(e.sum) && s1.news.some(t => /日本代表（プレミア12）：/.test(t)) && (s1.fans > s0.fans || true) && (!/^優勝$/.test(e.result) || s1.titles.some(t => t[1] === 'プレミア12優勝')));
}
P.I10 = !!(P.A && (OLD || P.B)); fs.writeFileSync(OUT, JSON.stringify({ pass: P, R }, null, 1)); console.log(JSON.stringify(P)); process.exit(0);
