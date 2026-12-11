// I4 2008年五輪（シーズン中の招集）：node t_oly.js <HD> <out.json>
const path = require('path'), fs = require('fs'); const [HD, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 121 }); h.newSeason({ team: 'G', year: 2008, leagueYear: 2008 });
const day = `(function(){ const N=window.__game.state.npb, S=N.S, K=tmLeague(N).intl||{}, H=(K.hold||{})['2008']||null; const out={ md:S.curMd, done:S.done, held:0, onRoster:[], back:!!(H&&H.__back), perTeam:{}, stat:{} };
  if(H){ for(const [id,x] of Object.entries(H)){ if(id==='__back') continue; out.perTeam[x.t]=(out.perTeam[x.t]||0)+1; if(!x.k) continue; out.held++; const T=N.L.teams[x.t]; const on=T&&(T.bat.includes(id)||T.pit.includes(id)); if(on) out.onRoster.push(id); out.stat[id]=JSON.stringify([(S.bs||{})[id]||null,(S.ps||{})[id]||null]); } }
  return JSON.stringify(out); })()`;
const L = []; const dates = []; for (let d = 1; d <= 31; d++) dates.push(`08-${String(d).padStart(2, '0')}`); dates.push('09-03', '09-06');
h.advanceTo('07-31'); L.push(JSON.parse(h.ev(day)));
for (const d of dates) { try { h.advanceTo(d); } catch (e) { if (e.code !== 'PAST_DATE') throw e; continue; } L.push(JSON.parse(h.ev(day))); } // 試合のない日はとばして進むので、過ぎた日は数えない
const bad = []; let first = null, last = null;
for (const x of L) { if (x.md >= 72 && x.md < 79) { if (!x.held) bad.push(`md${x.md}: 招集がない`); if (x.onRoster.length) bad.push(`md${x.md}: 一軍にいる ${x.onRoster.join(',')}`); if (!first) first = x; last = x; }
  for (const [t, n] of Object.entries(x.perTeam)) if (n > 3) bad.push(`md${x.md}: ${t} が ${n}人`); }
if (first && last) for (const id of Object.keys(first.stat)) if (first.stat[id] !== last.stat[id]) bad.push(`招集中に公式戦の成績が増えた ${id}`);
const aft = L.filter(x => x.md >= 79); const backOk = aft.length > 0 && aft[0].back; const notBack = aft.length ? aft[aft.length - 1] : null;
const e = JSON.parse(h.ev(`JSON.stringify((window.__game.state.npb.IH||[]).find(x=>x.y===2008&&x.kind==='oly')||null)`));
const rr = e && e.stages ? e.stages.filter(s => s.type === 'rr') : []; const cnt = {}; if (rr[0]) for (const g of rr[0].g) { cnt[g[0]] = (cnt[g[0]] || 0) + 1; cnt[g[1]] = (cnt[g[1]] || 0) + 1; }
const labs = e && e.stages ? e.stages.map(s => `${s.lab}:${s.type}:${s.g.length}`) : [];
const fmtOk = !!(rr[0] && rr[0].st.length === 8 && Object.keys(cnt).length === 8 && Object.values(cnt).every(v => v === 7) && labs.some(l => /^準決勝/.test(l)) && labs.some(l => /^決勝/.test(l)) && labs.some(l => /^3位決定戦/.test(l)));
const R = { days: L.map(x => [x.md, x.held, x.onRoster.length, x.back]), perTeamMax: Math.max(0, ...L.map(x => Math.max(0, ...Object.values(x.perTeam)))), bad: bad.slice(0, 20), backOk, backFirstMd: aft[0] && aft[0].md, result: e && e.result, v2: e && e.v2, ng: e && (e.games || []).length, labs, rrGames: cnt, held: first && first.held, err: h.errors.slice(0, 3) };
// md79 に戻ったか：最後の日に一軍にいない＝故障・入れ替えなど（数だけ記録）
R.notBackAtEnd = notBack ? notBack.onRoster.length : null;
const P = { I4: bad.length === 0 && backOk && fmtOk && !!(e && e.v2) && h.errors.length === 0, fmtOk };
fs.writeFileSync(OUT, JSON.stringify({ pass: P, R }, null, 1)); console.log(JSON.stringify(P)); process.exit(0);
