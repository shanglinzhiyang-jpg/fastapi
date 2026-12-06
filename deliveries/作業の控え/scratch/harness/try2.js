const { boot, newMgrGame, days } = require('./lib');
(async () => {
  const { b, p, errs, ev } = await boot(process.argv[2]);
  await newMgrGame(p, { team: 'T', league: { T: 1987 } });
  await ev(`(()=>{ window.__res=[]; const o=simGame; simGame=function(ctx,h,a,opt){ const r=o.apply(this,arguments); if(window.__res.length<3) window.__res.push({h:h&&h.id,a:a&&a.id,opt, hl:h&&h.lineup, keys:Object.keys(r), r}); return r;}; return 1;})()`);
  await days(p, 2);
  const out = await p.evaluate(() => { const x = window.__res[0]; if (!x) return 'none'; const r = x.r; const sum = {}; for (const k of Object.keys(r)) { const v = r[k]; sum[k] = Array.isArray(v) ? `array(${v.length}) ` + JSON.stringify(v[0] || null).slice(0, 220) : v && typeof v === 'object' ? 'obj keys:' + Object.keys(v).slice(0, 25).join(',') : JSON.stringify(v).slice(0, 80); } return { h: x.h, a: x.a, opt: x.opt, hl: x.hl, sum, bx: r.bx ? JSON.stringify(r.bx).slice(0, 1500) : null }; });
  console.log(JSON.stringify(out, null, 1));
  console.log(errs.slice(0, 5).join('\n'));
  await b.close();
})();
